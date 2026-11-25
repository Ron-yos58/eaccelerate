create table eac_private.finalisations (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.eac_records(id),
  term_id uuid not null references public.terms(id),
  actor_id uuid not null references public.app_users(id),
  created_at timestamptz not null default now(),
  snapshot jsonb not null
);
alter table public.eac_records add column finalisation_id uuid references eac_private.finalisations(id);

create sequence eac_private.official_number_seq;
create table eac_private.issued_documents (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('EAC-' || nextval('eac_private.official_number_seq')::text),
  kind text not null check (kind in ('record', 'advisor_recap', 'term_report')),
  finalisation_id uuid unique references eac_private.finalisations(id),
  programme_id uuid not null references public.programmes(id),
  term_id uuid not null references public.terms(id),
  recipient_id uuid references public.app_users(id),
  created_at timestamptz not null default now(),
  snapshot jsonb not null,
  archived_at timestamptz
);
-- Only recaps are restricted to one issue per recipient and term. A student
-- may receive a new issue after an authorised reopening.
create unique index issued_advisor_recap_idx on eac_private.issued_documents(term_id, recipient_id)
  where kind = 'advisor_recap';

create table eac_private.outbox (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id),
  document_id uuid references eac_private.issued_documents(id),
  event_key text not null unique,
  event_type text not null check (event_type in ('archive', 'mail')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  state text not null default 'queued' check (state in ('queued', 'running', 'done', 'failed')),
  attempt integer not null default 0,
  first_attempt_at timestamptz,
  lease_id uuid,
  lease_until timestamptz,
  error_code text
);
create index eac_outbox_state_idx on eac_private.outbox (programme_id, state, created_at);

create table eac_private.batch_jobs (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id),
  term_id uuid not null references public.terms(id),
  actor_id uuid not null references public.app_users(id),
  created_at timestamptz not null default now()
);
create table eac_private.batch_items (
  job_id uuid not null references eac_private.batch_jobs(id),
  record_id uuid not null references public.eac_records(id),
  document_id uuid references eac_private.issued_documents(id),
  reason text,
  primary key (job_id, record_id)
);
alter table eac_private.finalisations enable row level security;
alter table eac_private.issued_documents enable row level security;
alter table eac_private.outbox enable row level security;
alter table eac_private.batch_jobs enable row level security;
alter table eac_private.batch_items enable row level security;

create trigger finalisations_append_only before update or delete or truncate on eac_private.finalisations
for each statement execute function eac_private.prevent_audit_rewrite();

create function eac_private.preserve_issued_document()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'archived_at') is distinct from (to_jsonb(old) - 'archived_at')
    or old.archived_at is not null and new.archived_at is distinct from old.archived_at then
    raise exception 'issued_document_immutable';
  end if;
  return new;
end;
$$;
create trigger preserve_issued_document before update on eac_private.issued_documents
for each row execute function eac_private.preserve_issued_document();
create trigger issued_documents_no_delete before delete or truncate on eac_private.issued_documents
for each statement execute function eac_private.prevent_audit_rewrite();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('official-documents', 'official-documents', false, 3145728, array['application/pdf']);

create function eac_private.enqueue_archive(d eac_private.issued_documents)
returns void language sql security definer set search_path = ''
as $$
  insert into eac_private.outbox (programme_id, document_id, event_key, event_type)
  values (d.programme_id, d.id, 'archive:' || d.id::text, 'archive')
  on conflict (event_key) do nothing;
$$;

create function public.official_eac_record(p_record uuid, p_action text, p_term uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  e public.eac_records;
  s public.students;
  d eac_private.issued_documents;
  actor uuid := eac_private.current_app_user_id();
  assessment jsonb;
  snapshot jsonb;
  frozen uuid;
begin
  select r.* into e from public.eac_records r join public.students st on st.id = r.student_id
  where r.id = p_record and eac_private.is_programme_admin(st.programme_id) for update of r;
  if not found then return null; end if;
  select * into s from public.students where id = e.student_id;
  if p_action = 'reopen' then
    if e.status <> 'finalized' then raise exception 'record_not_finalized'; end if;
    if length(coalesce(btrim(p_reason), '')) not between 1 and 1500 then raise exception 'reason_required'; end if;
    update public.eac_records set status = 'reopened', finalisation_id = null where id = e.id;
    insert into eac_private.audit_events (actor_user_id, programme_id, cohort_id, action,
      resource_type, resource_id, outcome, rationale)
    values (actor, s.programme_id, s.cohort_id, 'record.reopen', 'eac_record', e.id, 'succeeded', btrim(p_reason));
    return jsonb_build_object('status', 'reopened');
  end if;

  if e.status = 'finalized' then
    select f.snapshot, f.term_id, f.id into snapshot, p_term, frozen
      from eac_private.finalisations f where f.id = e.finalisation_id;
  else
    if p_action = 'publish' then raise exception 'record_not_finalized'; end if;
    if p_action not in ('finalize', 'preview') then raise exception 'invalid_command'; end if;
    if not exists(select 1 from public.terms t where t.id = p_term) then raise exception 'invalid_term'; end if;
    assessment := eac_private.record_progress(e.id);
    snapshot := jsonb_build_object('title', 'Ringkasan catatan EAC', 'name', s.full_name, 'npm', s.npm,
      'programme', (select name from public.programmes where id = s.programme_id),
      'term', (select code from public.terms where id = p_term), 'assessment', assessment,
      'activities', (select coalesce(jsonb_agg(jsonb_build_object(
        'title', a.title, 'date', a.activity_date, 'bucket', a.approved_bucket, 'points', a.approved_points)
        order by a.activity_date, a.id), '[]'::jsonb)
        from public.submissions a where a.eac_record_id = e.id and a.status = 'approved'));
    if p_action = 'finalize' then
      if assessment->>'status' <> 'eligible' or exists (
        select 1 from public.submissions a where a.eac_record_id = e.id
        and a.status in ('submitted', 'revision_requested')
      ) then raise exception 'record_not_ready'; end if;
      insert into eac_private.finalisations(record_id, term_id, actor_id, snapshot)
      values (e.id, p_term, actor, snapshot) returning id into frozen;
      update public.eac_records set status = 'finalized', finalisation_id = frozen where id = e.id;
      insert into eac_private.audit_events (actor_user_id, programme_id, cohort_id, term_id, action,
        resource_type, resource_id, outcome)
      values (actor, s.programme_id, s.cohort_id, p_term, 'record.finalize', 'eac_record', e.id, 'succeeded');
    end if;
  end if;

  if p_action = 'preview' then
    return jsonb_build_object('snapshot', snapshot);
  elsif p_action = 'finalize' then
    return jsonb_build_object('status', 'finalized', 'finalisationId', frozen);
  elsif p_action = 'publish' then
    insert into eac_private.issued_documents(kind, finalisation_id, programme_id, term_id, recipient_id, snapshot)
    values ('record', frozen, s.programme_id, p_term, s.user_id, snapshot)
    on conflict (finalisation_id) do nothing returning * into d;
    if d.id is not null then
      perform eac_private.enqueue_archive(d);
      insert into eac_private.audit_events (actor_user_id, programme_id, term_id, action,
        resource_type, resource_id, outcome)
      values (actor, s.programme_id, p_term, 'document.publish', 'document', d.id, 'queued');
    else
      select * into d from eac_private.issued_documents where finalisation_id = frozen;
    end if;
    return jsonb_build_object('id', d.id, 'number', d.number, 'archived', d.archived_at is not null);
  end if;
  raise exception 'invalid_command';
end;
$$;

create function eac_private.may_read_document(d eac_private.issued_documents)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (d.kind <> 'advisor_recap' and eac_private.is_programme_admin(d.programme_id))
    or (d.recipient_id = eac_private.current_app_user_id() and d.kind in ('record', 'advisor_recap'))
    or (d.kind = 'term_report' and exists (
      select 1 from public.role_assignments r
      where r.user_id = eac_private.current_app_user_id() and r.role = 'deputy_dean'
        and (r.programme_id is null or r.programme_id = d.programme_id)));
$$;

create function public.eac_documents(p_programme uuid, p_query text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb)
  from (select d.id, d.number, d.kind, d.archived_at, d.created_at,
      d.snapshot->>'name' as name, d.snapshot->>'term' as term, f.record_id
    from eac_private.issued_documents d left join eac_private.finalisations f on f.id = d.finalisation_id
    where eac_private.may_read_document(d)
      and (p_programme is null or d.programme_id = p_programme)
      and (coalesce(p_query, '') = '' or position(lower(p_query) in lower(
        concat_ws(' ', d.number, d.snapshot->>'name', d.snapshot->>'npm', d.snapshot->>'term'))) > 0)
    order by d.created_at desc, d.id limit 100) x
  where eac_private.current_app_user_id() is not null;
$$;

create function public.eac_document_location(p_document uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select d.id::text || '.pdf' from eac_private.issued_documents d
  where d.id = p_document and d.archived_at is not null and eac_private.may_read_document(d);
$$;

create function public.create_eac_batch(p_programme uuid, p_term uuid, p_records jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare job uuid; r uuid; issue jsonb;
begin
  if not eac_private.is_programme_admin(p_programme) then return null; end if;
  if not exists (select 1 from public.terms where id = p_term)
    or jsonb_typeof(p_records) is distinct from 'array'
    or jsonb_array_length(p_records) not between 1 and 100 then raise exception 'invalid_batch'; end if;
  insert into eac_private.batch_jobs(programme_id, term_id, actor_id)
  values (p_programme, p_term, eac_private.current_app_user_id()) returning id into job;
  for r in select distinct value::uuid from jsonb_array_elements_text(p_records) order by 1 loop
    if not exists (select 1 from public.eac_records e join public.students s on s.id = e.student_id
      where e.id = r and s.programme_id = p_programme) then raise exception 'invalid_batch_scope'; end if;
    begin
      perform public.official_eac_record(r, 'finalize', p_term, null);
      issue := public.official_eac_record(r, 'publish', p_term, null);
      insert into eac_private.batch_items(job_id, record_id, document_id)
      values (job, r, (issue->>'id')::uuid);
    exception when raise_exception then
      if sqlerrm <> 'record_not_ready' then raise; end if;
      insert into eac_private.batch_items(job_id, record_id, reason) values (job, r, 'record_not_ready');
    end;
  end loop;
  insert into eac_private.audit_events(actor_user_id, programme_id, term_id, action, resource_type, resource_id, outcome)
  values (eac_private.current_app_user_id(), p_programme, p_term, 'batch.create', 'batch', job, 'queued');
  return job;
end;
$$;

create function public.eac_batches(p_programme uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', j.id, 'createdAt', j.created_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
      'recordId', i.record_id, 'npm', s.npm, 'documentId', i.document_id, 'number', d.number,
      'state', case when i.reason is not null then 'skipped' when x.state = 'failed' then 'failed'
        when d.archived_at is not null then 'succeeded' else 'pending' end,
      'reason', coalesce(i.reason, x.error_code), 'delivery', m.state) order by s.npm), '[]'::jsonb)
      from eac_private.batch_items i join public.eac_records e on e.id = i.record_id
      join public.students s on s.id = e.student_id
      left join eac_private.issued_documents d on d.id = i.document_id
      left join eac_private.outbox x on x.document_id = d.id and x.event_type = 'archive'
      left join eac_private.outbox m on m.event_key = 'mail:' || d.id::text
      where i.job_id = j.id)) order by j.created_at desc), '[]'::jsonb)
  from (select * from eac_private.batch_jobs where programme_id = p_programme
    order by created_at desc limit 20) j
  where eac_private.is_programme_admin(p_programme);
$$;

-- Queue claims and acknowledgements are service-only. Stable locked keys let
-- a worker recover whether the archive write succeeded before the DB response.
create function public.claim_eac_work(p_programme uuid, p_can_mail boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare w eac_private.outbox; d eac_private.issued_documents; email text;
begin
  update eac_private.outbox set state = 'failed', error_code = 'manual_delivery_check',
    lease_id = null, lease_until = null
  where event_type = 'mail' and first_attempt_at < now() - interval '23 hours'
    and (p_programme is null or programme_id = p_programme)
    and (state = 'queued' or (state = 'running' and lease_until < now()));
  select * into w from eac_private.outbox
  where (p_programme is null or programme_id = p_programme)
    and (event_type = 'archive' or p_can_mail)
    and (state = 'queued' or (state = 'running' and lease_until < now()))
  order by created_at, id limit 1 for update skip locked;
  if not found then return null; end if;
  update eac_private.outbox set state = 'running', lease_id = gen_random_uuid(),
    lease_until = now() + interval '2 minutes', attempt = attempt + 1,
    first_attempt_at = coalesce(first_attempt_at, now())
  where id = w.id returning * into w;
  select * into d from eac_private.issued_documents where id = w.document_id;
  select u.email into email from public.app_users u
    where u.id = coalesce(d.recipient_id, (w.payload->>'recipientId')::uuid);
  return to_jsonb(w) || jsonb_build_object('snapshot', d.snapshot, 'number', d.number,
    'recipient', email, 'kind', d.kind);
end;
$$;

create function eac_private.queue_submission_alert()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare s public.students;
begin
  select st.* into s from public.submissions a
    join public.eac_records e on e.id = a.eac_record_id
    join public.students st on st.id = e.student_id where a.id = new.submission_id;
  if new.status = 'submitted' then
    insert into eac_private.outbox(programme_id, event_key, event_type, payload)
    select s.programme_id, 'review:' || new.id::text || ':' || r.user_id::text, 'mail',
      jsonb_build_object('recipientId', r.user_id, 'notice', 'review')
    from public.role_assignments r where r.role = 'programme_admin' and r.programme_id = s.programme_id
    on conflict (event_key) do nothing;
  elsif new.status in ('approved', 'rejected', 'revision_requested') and s.user_id is not null then
    insert into eac_private.outbox(programme_id, event_key, event_type, payload)
    values (s.programme_id, 'decision:' || new.id::text, 'mail',
      jsonb_build_object('recipientId', s.user_id, 'notice', new.status))
    on conflict (event_key) do nothing;
  end if;
  return new;
end;
$$;
create trigger submission_alert after insert on public.submission_history
for each row execute function eac_private.queue_submission_alert();

create function public.finish_eac_work(p_id uuid, p_lease uuid, p_error text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare w eac_private.outbox; d eac_private.issued_documents;
begin
  select * into w from eac_private.outbox
  where id = p_id and lease_id = p_lease and state = 'running' for update;
  if not found then return false; end if;
  update eac_private.outbox set state = case when p_error is null then 'done' else 'failed' end,
    error_code = p_error, lease_id = null, lease_until = null where id = w.id;
  if p_error is null and w.event_type = 'archive' then
    update eac_private.issued_documents set archived_at = coalesce(archived_at, now())
    where id = w.document_id returning * into d;
    if d.recipient_id is not null then
      insert into eac_private.outbox(programme_id, document_id, event_key, event_type)
      values (d.programme_id, d.id, 'mail:' || d.id::text, 'mail') on conflict(event_key) do nothing;
    end if;
  elsif p_error is not null and w.event_type = 'archive' then
    insert into eac_private.outbox(programme_id, event_key, event_type, payload)
    select w.programme_id, 'archive-failed:' || w.id::text || ':' || r.user_id::text, 'mail',
      jsonb_build_object('recipientId', r.user_id, 'notice', 'archive_failed')
    from public.role_assignments r where r.role = 'programme_admin' and r.programme_id = w.programme_id
    on conflict(event_key) do nothing;
  end if;
  return true;
end;
$$;

create function public.retry_eac_work(p_programme uuid)
returns integer language plpgsql security definer set search_path = ''
as $$
declare retried integer;
begin
  if not eac_private.is_programme_admin(p_programme) then return null; end if;
  update eac_private.outbox set state = 'queued', error_code = null
  where programme_id = p_programme and state = 'failed' and attempt < 6
    and error_code is distinct from 'manual_delivery_check';
  get diagnostics retried = row_count;
  return retried;
end;
$$;

revoke all on function eac_private.enqueue_archive(eac_private.issued_documents),
  eac_private.may_read_document(eac_private.issued_documents) from public, anon, authenticated;
revoke all on function public.official_eac_record(uuid, text, uuid, text), public.eac_documents(uuid, text),
  public.eac_document_location(uuid), public.create_eac_batch(uuid, uuid, jsonb),
  public.eac_batches(uuid), public.retry_eac_work(uuid) from public, anon, authenticated;
grant execute on function public.official_eac_record(uuid, text, uuid, text), public.eac_documents(uuid, text),
  public.eac_document_location(uuid), public.create_eac_batch(uuid, uuid, jsonb),
  public.eac_batches(uuid), public.retry_eac_work(uuid) to authenticated;
revoke all on function public.claim_eac_work(uuid, boolean), public.finish_eac_work(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.claim_eac_work(uuid, boolean), public.finish_eac_work(uuid, uuid, text)
  to service_role;
