create function eac_private.has_report_role(p_role public.app_role, p_programme uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.role_assignments r
    where r.user_id = eac_private.current_app_user_id() and r.role = p_role
      and (r.programme_id is null or r.programme_id = p_programme));
$$;
revoke all on function eac_private.has_report_role(public.app_role, uuid) from public, anon, authenticated;

create function eac_private.advisor_rows(p_advisor uuid, p_term uuid)
returns table (student_id uuid, programme_id uuid, npm text, name text, programme text,
  total integer, status text)
language sql stable security definer set search_path = ''
as $$
  select s.id, p.id, s.npm, s.full_name, p.name, (a.progress->>'total')::integer,
    case when e.status = 'finalized' then 'finalized' else a.progress->>'status' end
  from public.advisor_assignments aa join public.students s on s.id = aa.student_id
  join public.programmes p on p.id = s.programme_id
  join public.eac_records e on e.student_id = s.id
  cross join lateral (select eac_private.record_progress(e.id) as progress) a
  where aa.term_id = p_term and aa.advisor_user_id = p_advisor
    and exists (select 1 from public.role_assignments r where r.user_id = p_advisor
      and r.role = 'advisor' and (r.programme_id is null or r.programme_id = p.id));
$$;
revoke all on function eac_private.advisor_rows(uuid, uuid) from public, anon, authenticated;

-- Historical recaps remain archived. Their student data is available only
-- while the recipient still has access to every advisee in the snapshot.
create or replace function eac_private.may_read_document(d eac_private.issued_documents)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (d.kind <> 'advisor_recap' and eac_private.is_programme_admin(d.programme_id))
    or (d.kind = 'record' and d.recipient_id = eac_private.current_app_user_id())
    or (d.kind = 'term_report' and eac_private.has_report_role('deputy_dean', d.programme_id))
    or (d.kind = 'advisor_recap' and d.recipient_id = eac_private.current_app_user_id()
      and exists(select 1 from eac_private.advisor_rows(d.recipient_id, d.term_id))
      and not exists (
        select 1 from jsonb_array_elements(d.snapshot->'students') as item
        where not exists (select 1 from eac_private.advisor_rows(d.recipient_id, d.term_id) a
          where a.npm = item->>'npm')
      ));
$$;

create function public.advisor_dashboard(p_term uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'terms', (select coalesce(jsonb_agg(jsonb_build_object('id', term.id, 'code', term.code)
      order by term.starts_on desc), '[]'::jsonb) from public.terms term
      where term.id in (select aa.term_id from public.advisor_assignments aa
        where aa.advisor_user_id = eac_private.current_app_user_id())),
    'students', (select coalesce(jsonb_agg(to_jsonb(a) - 'programme_id' order by a.npm), '[]'::jsonb)
      from eac_private.advisor_rows(eac_private.current_app_user_id(), p_term) a),
    'recap', (select jsonb_build_object('id', d.id, 'number', d.number, 'archived', d.archived_at is not null)
      from eac_private.issued_documents d where d.kind = 'advisor_recap'
      and d.recipient_id = eac_private.current_app_user_id() and d.term_id = p_term)
  ) where exists (select 1 from public.role_assignments where
    user_id = eac_private.current_app_user_id() and role = 'advisor');
$$;

create function public.prepare_advisor_recap(p_term uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare actor uuid := eac_private.current_app_user_id(); d eac_private.issued_documents;
  programme uuid; advisees jsonb;
begin
  select (array_agg(a.programme_id order by a.programme_id))[1],
    jsonb_agg(to_jsonb(a) - 'programme_id' - 'student_id' order by a.npm)
  into programme, advisees from eac_private.advisor_rows(actor, p_term) a;
  if programme is null then return null; end if;
  insert into eac_private.issued_documents(kind, programme_id, term_id, recipient_id, snapshot)
  values ('advisor_recap', programme, p_term, actor, jsonb_build_object(
    'title', 'Rekap EAC Dosen Wali', 'name', (select full_name from public.app_users where id = actor),
    'term', (select code from public.terms where id = p_term), 'students', advisees))
  on conflict (term_id, recipient_id) where kind = 'advisor_recap' do nothing returning * into d;
  if d.id is not null then
    perform eac_private.enqueue_archive(d);
    insert into eac_private.audit_events(actor_user_id, programme_id, term_id, action, resource_type, resource_id, outcome)
      values (actor, programme, p_term, 'advisor.recap', 'document', d.id, 'queued');
  else
    select * into d from eac_private.issued_documents where term_id = p_term and recipient_id = actor
      and kind = 'advisor_recap';
  end if;
  return jsonb_build_object('id', d.id, 'number', d.number, 'archived', d.archived_at is not null);
end;
$$;

create table eac_private.semester_reports (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes(id),
  term_id uuid not null references public.terms(id),
  prepared_by uuid not null references public.app_users(id),
  created_at timestamptz not null default now(),
  snapshot jsonb not null,
  approval_reason text,
  approved_by uuid references public.app_users(id),
  approved_at timestamptz,
  document_id uuid unique references eac_private.issued_documents(id),
  unique(programme_id, term_id)
);
alter table eac_private.semester_reports enable row level security;

create function public.semester_report(p_programme uuid, p_term uuid, p_action text, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r eac_private.semester_reports; d eac_private.issued_documents;
  actor uuid := eac_private.current_app_user_id();
  admin boolean := eac_private.is_programme_admin(p_programme);
  deputy boolean := eac_private.has_report_role('deputy_dean', p_programme);
  snapshot jsonb;
begin
  if not (admin or deputy) then return null; end if;
  if p_action = 'prepare' and admin then
    if not exists(select 1 from public.terms where id = p_term) then raise exception 'invalid_term'; end if;
    select jsonb_build_object('title', 'Laporan EAC semester', 'programme', p.name,
      'term', (select code from public.terms where id = p_term),
      'students', (select coalesce(jsonb_agg(jsonb_build_object(
        'npm', x.npm, 'name', x.full_name, 'programme', p.name, 'total', x.total, 'status', x.status)
        order by x.npm), '[]'::jsonb)
        from (
          select s.npm, s.full_name, coalesce(sum(a.approved_points)
            filter (where a.status = 'approved'), 0) as total, e.status
          from public.students s join public.eac_records e on e.student_id = s.id
          left join public.submissions a on a.eac_record_id = e.id and a.term_id = p_term
          where s.programme_id = p_programme group by s.npm, s.full_name, e.status
        ) x))
    into snapshot from public.programmes p where p.id = p_programme;
    insert into eac_private.semester_reports(programme_id, term_id, prepared_by, snapshot)
    values (p_programme, p_term, actor, snapshot)
    on conflict(programme_id, term_id) do nothing returning * into r;
    if r.id is not null then
      insert into eac_private.audit_events(actor_user_id, programme_id, term_id, action, resource_type, resource_id, outcome)
      values(actor, p_programme, p_term, 'report.prepare', 'semester_report', r.id, 'succeeded');
    end if;
  elsif p_action = 'approve' and deputy then
    if length(coalesce(btrim(p_reason), '')) not between 1 and 1500 then raise exception 'reason_required'; end if;
    select * into r from eac_private.semester_reports
      where programme_id = p_programme and term_id = p_term for update;
    if not found then raise exception 'report_missing'; end if;
    if r.approved_by is null then
      insert into eac_private.issued_documents(kind, programme_id, term_id, snapshot)
      values ('term_report', p_programme, p_term, r.snapshot) returning * into d;
      perform eac_private.enqueue_archive(d);
      update eac_private.semester_reports set approved_by = actor, approved_at = now(),
        approval_reason = btrim(p_reason), document_id = d.id where id = r.id;
      insert into eac_private.audit_events(actor_user_id, programme_id, term_id, action,
        resource_type, resource_id, outcome, rationale)
      values (actor, p_programme, p_term, 'report.approve', 'semester_report', r.id, 'succeeded', btrim(p_reason));
    end if;
  elsif p_action <> 'read' then return null;
  end if;
  select * into r from eac_private.semester_reports where programme_id = p_programme and term_id = p_term;
  if not found then return jsonb_build_object('status', 'missing'); end if;
  return (to_jsonb(r) - 'prepared_by' - 'approved_by') || jsonb_build_object(
    'status', case when r.approved_at is null then 'prepared' else 'approved' end,
    'archived', exists(select 1 from eac_private.issued_documents x
      where x.id = r.document_id and x.archived_at is not null));
end;
$$;

create function public.eac_aggregate_insights()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(groups) order by programme, cohort), '[]'::jsonb)
  from (
    select p.name as programme, c.admission_year as cohort, count(*)::integer as students,
      case when count(*) filter (where e.status = 'finalized') >= 5
        and count(*) filter (where e.status <> 'finalized') >= 5
        then count(*) filter (where e.status = 'finalized')::integer end as finalized
    from public.programmes p join public.students s on s.programme_id = p.id
    join public.cohorts c on c.id = s.cohort_id join public.eac_records e on e.student_id = s.id
    where eac_private.has_report_role('manager', p.id)
    group by p.id, c.id having count(*) >= 5
  ) groups
  where exists(select 1 from public.role_assignments where
    user_id = eac_private.current_app_user_id() and role = 'manager');
$$;

revoke all on function public.advisor_dashboard(uuid), public.prepare_advisor_recap(uuid),
  public.semester_report(uuid, uuid, text, text), public.eac_aggregate_insights()
  from public, anon, authenticated;
grant execute on function public.advisor_dashboard(uuid), public.prepare_advisor_recap(uuid),
  public.semester_report(uuid, uuid, text, text), public.eac_aggregate_insights() to authenticated;
