create type public.submission_status as enum (
  'draft', 'submitted', 'revision_requested', 'approved', 'rejected', 'locked'
);
create type public.evidence_kind as enum ('certificate', 'supporting');

-- The pilot models terms at faculty level. An Admin may manage whether a term
-- is open for their own programme, with the faculty-wide flag remaining a hard gate.
create table public.programme_term_access (
  programme_id uuid not null references public.programmes(id),
  term_id uuid not null references public.terms(id),
  is_open boolean not null,
  primary key (programme_id, term_id)
);
alter table public.programme_term_access enable row level security;
revoke all on public.programme_term_access from public, anon, authenticated;

create function eac_private.programme_term_is_open(p_programme uuid, p_term uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select t.is_active and coalesce(a.is_open, true) from public.terms t
    left join public.programme_term_access a on a.term_id = t.id and a.programme_id = p_programme
    where t.id = p_term
  ), false);
$$;
revoke all on function eac_private.programme_term_is_open(uuid, uuid) from public, anon, authenticated;

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  eac_record_id uuid not null references public.eac_records (id),
  term_id uuid not null references public.terms (id),
  status public.submission_status not null default 'draft',
  title text not null default '' check (length(title) <= 150),
  description text not null default '' check (length(description) <= 2000),
  activity_date date,
  activity_role text not null default '' check (length(activity_role) <= 100),
  activity_level text not null default '' check (length(activity_level) <= 100),
  duration text not null default '' check (length(duration) <= 100),
  result text not null default '' check (length(result) <= 150),
  bucket public.eac_credit_bucket,
  catalogue_entry_id uuid references public.catalogue_entries (id),
  outside_catalogue boolean not null default false,
  course_related boolean not null default false,
  mbkm_related boolean not null default false,
  multi_pillar boolean not null default false,
  external_organiser boolean not null default false,
  approved_bucket public.eac_credit_bucket,
  approved_points integer check (approved_points >= 0),
  updated_at timestamptz not null default now(),
  check (not outside_catalogue or catalogue_entry_id is null),
  check ((approved_bucket is null) = (approved_points is null))
);

create index submissions_eac_record_idx on public.submissions (eac_record_id);

create table public.submission_evidence (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id),
  object_key text not null unique,
  filename text not null check (length(btrim(filename)) between 1 and 160),
  kind public.evidence_kind not null,
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes between 1 and 3145728),
  attached_at timestamptz not null default now(),
  removed_at timestamptz
);

create index submission_evidence_submission_idx on public.submission_evidence (submission_id);

create table public.submission_history (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.submissions (id),
  status public.submission_status not null,
  actor_id uuid not null references public.app_users (id),
  occurred_at timestamptz not null default now(),
  note text,
  snapshot jsonb
);

create index submission_history_submission_idx on public.submission_history (submission_id, id);

alter table public.submissions enable row level security;
alter table public.submission_evidence enable row level security;
alter table public.submission_history enable row level security;
revoke all on public.submissions, public.submission_evidence, public.submission_history
  from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 3145728, array['application/pdf', 'image/jpeg', 'image/png']);

-- Storage objects stay server-only. This helper identifies a student's own EAC record,
-- not other records the same person might see as Admin Prodi or Dosen Wali.
create function eac_private.own_student_eac()
returns uuid language sql stable security definer set search_path = ''
as $$
  select e.id
  from public.eac_records e
  join public.students s on s.id = e.student_id
  join public.role_assignments r on r.user_id = s.user_id and r.role = 'student'
    and (r.programme_id is null or r.programme_id = s.programme_id)
  where s.user_id = (select eac_private.current_app_user_id())
  limit 1;
$$;
revoke all on function eac_private.own_student_eac() from public, anon, authenticated;

create function public.student_submission_command(
  p_action text, p_submission_id uuid, p_data jsonb
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  record_id uuid;
  record_status public.eac_record_status;
  student_programme uuid;
  activity public.submissions;
  target_term uuid;
  saved_id uuid;
  evidence_key text;
  object_metadata jsonb;
  effective_version uuid;
begin
  record_id := eac_private.own_student_eac();
  if record_id is null then return null; end if;
  select e.status, s.programme_id into record_status, student_programme
    from public.eac_records e join public.students s on s.id = e.student_id
    where e.id = record_id for update of e;

  if p_submission_id is not null then
    select s.* into activity from public.submissions s
    where s.id = p_submission_id and s.eac_record_id = record_id;
    if not found then return null; end if;
    if activity.status not in ('draft', 'revision_requested') then
      raise exception 'submission_locked';
    end if;
    target_term := activity.term_id;
  elsif p_action = 'save' then
    target_term := (p_data->>'termId')::uuid;
  else
    return null;
  end if;

  if record_status = 'finalized' then raise exception 'record_finalized'; end if;
  perform 1 from public.terms t where t.id = target_term and t.is_active for share;
  if not found or not eac_private.programme_term_is_open(student_programme, target_term)
    then raise exception 'term_inactive'; end if;

  if p_action = 'save' then
    if p_submission_id is null then
      insert into public.submissions (eac_record_id, term_id)
      values (record_id, target_term) returning id into p_submission_id;
    end if;
    update public.submissions s set
      title = coalesce(btrim(p_data->>'title'), ''),
      description = coalesce(btrim(p_data->>'description'), ''),
      activity_date = nullif(p_data->>'activityDate', '')::date,
      activity_role = coalesce(btrim(p_data->>'activityRole'), ''),
      activity_level = coalesce(btrim(p_data->>'activityLevel'), ''),
      duration = coalesce(btrim(p_data->>'duration'), ''),
      result = coalesce(btrim(p_data->>'result'), ''),
      bucket = nullif(p_data->>'bucket', '')::public.eac_credit_bucket,
      catalogue_entry_id = nullif(p_data->>'catalogueEntryId', '')::uuid,
      outside_catalogue = coalesce((p_data->>'outsideCatalogue')::boolean, false),
      course_related = coalesce((p_data->>'courseRelated')::boolean, false),
      mbkm_related = coalesce((p_data->>'mbkmRelated')::boolean, false),
      multi_pillar = coalesce((p_data->>'multiPillar')::boolean, false),
      external_organiser = coalesce((p_data->>'externalOrganiser')::boolean, false),
      updated_at = now()
    where s.id = p_submission_id;

  elsif p_action = 'attach' then
    if (select count(*) from public.submission_evidence e
        where e.submission_id = p_submission_id and e.removed_at is null) >= 6 then
      raise exception 'evidence_limit';
    end if;
    evidence_key := p_data->>'objectKey';
    if evidence_key is null or evidence_key !~ ('^' || p_submission_id::text || '/[0-9a-f-]{36}$') then
      raise exception 'evidence_missing';
    end if;
    select o.metadata into object_metadata from storage.objects o
    where o.bucket_id = 'evidence' and o.name = evidence_key;
    if not found or object_metadata->>'mimetype' is null or object_metadata->>'size' is null then
      raise exception 'evidence_missing';
    end if;
    insert into public.submission_evidence
      (submission_id, object_key, filename, kind, content_type, size_bytes)
    values (p_submission_id, evidence_key, p_data->>'filename',
      (p_data->>'kind')::public.evidence_kind, object_metadata->>'mimetype',
      (object_metadata->>'size')::integer)
    returning id into saved_id;
    return saved_id;

  elsif p_action = 'remove' then
    update public.submission_evidence e set removed_at = now()
    where e.submission_id = p_submission_id and e.removed_at is null
      and e.id = (p_data->>'evidenceId')::uuid
    returning e.id into saved_id;
    if saved_id is null then return null; end if;

  elsif p_action = 'submit' then
    if activity.title = '' or activity.description = '' or activity.activity_date is null
      or activity.activity_role = '' or activity.activity_level = '' or activity.bucket is null then
      raise exception 'activity_incomplete';
    end if;
    if not activity.outside_catalogue then
      select v.id into effective_version from public.policy_versions v
      where v.effective_from <= timezone('Asia/Jakarta', now())::date
      order by v.effective_from desc limit 1;
      if not exists (
        select 1 from public.catalogue_entries c
        where c.id = activity.catalogue_entry_id and c.bucket = activity.bucket
          and c.policy_version_id = effective_version
      ) then raise exception 'catalogue_selection_required'; end if;
    end if;
    if not exists (select 1 from public.submission_evidence e
      where e.submission_id = p_submission_id and e.removed_at is null) then
      raise exception 'evidence_required';
    end if;
    if activity.external_organiser and (
      select count(distinct e.kind) from public.submission_evidence e
      where e.submission_id = p_submission_id and e.removed_at is null
    ) <> 2 then raise exception 'external_evidence_required'; end if;

    update public.submissions set status = 'submitted', updated_at = now()
    where id = p_submission_id;
    insert into public.submission_history (submission_id, status, actor_id, snapshot)
    values (p_submission_id, 'submitted', eac_private.current_app_user_id(),
      jsonb_build_object('activity', to_jsonb(activity), 'evidence', (
        select jsonb_agg(jsonb_build_object('id', e.id, 'filename', e.filename, 'kind', e.kind)
          order by e.attached_at, e.id)
        from public.submission_evidence e
        where e.submission_id = p_submission_id and e.removed_at is null
      )));
  elsif p_action <> 'check_editable' then
    raise exception 'invalid_command';
  end if;
  return p_submission_id;
end;
$$;

create function public.student_evidence_location(p_submission_id uuid, p_evidence_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('objectKey', e.object_key, 'filename', e.filename)
  from public.submission_evidence e
  join public.submissions s on s.id = e.submission_id
  where s.eac_record_id = (select eac_private.own_student_eac())
    and s.id = p_submission_id and e.id = p_evidence_id and e.removed_at is null;
$$;

create function public.student_portal()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object('name', s.full_name, 'npm', s.npm, 'programme', p.name,
      'cohort', c.admission_year, 'recordStatus', e.status),
    'policy', policy.data,
    'terms', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'code', t.code)
      order by t.starts_on desc, t.id) from public.terms t
      where eac_private.programme_term_is_open(s.programme_id, t.id)), '[]'::jsonb),
    'catalogue', coalesce((select jsonb_agg(jsonb_build_object(
      'id', ce.id, 'bucket', ce.bucket, 'title', ce.title, 'points', ce.points,
      'reviewNote', ce.review_note) order by ce.source_table, ce.source_row)
      from public.catalogue_entries ce where ce.policy_version_id = (policy.data->>'id')::uuid), '[]'::jsonb),
    'submissions', coalesce((select jsonb_agg((to_jsonb(a) - 'eac_record_id') || jsonb_build_object(
      'term_code', t.code, 'term_active', eac_private.programme_term_is_open(s.programme_id, t.id),
      'evidence', coalesce((select jsonb_agg(jsonb_build_object(
        'id', ev.id, 'filename', ev.filename, 'kind', ev.kind) order by ev.attached_at, ev.id)
        from public.submission_evidence ev
        where ev.submission_id = a.id and ev.removed_at is null), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object(
        'id', h.id, 'status', h.status, 'occurred_at', h.occurred_at, 'note', h.note)
        order by h.id desc) from public.submission_history h where h.submission_id = a.id), '[]'::jsonb))
      order by a.updated_at desc, a.id)
      from public.submissions a join public.terms t on t.id = a.term_id
      where a.eac_record_id = e.id), '[]'::jsonb)
  )
  from public.eac_records e
  join public.students s on s.id = e.student_id
  join public.programmes p on p.id = s.programme_id
  join public.cohorts c on c.id = s.cohort_id
  cross join lateral (select public.read_eac_policy(c.admission_year,
    timezone('Asia/Jakarta', now())::date) as data) policy
  where e.id = (select eac_private.own_student_eac());
$$;

revoke all on function public.student_submission_command(text, uuid, jsonb),
  public.student_evidence_location(uuid, uuid), public.student_portal()
  from public, anon, authenticated;
grant execute on function public.student_submission_command(text, uuid, jsonb),
  public.student_evidence_location(uuid, uuid), public.student_portal() to authenticated;
