create function eac_private.record_progress(p_record uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with source as (
    select public.read_eac_policy(c.admission_year, timezone('Asia/Jakarta', now())::date) as policy
    from public.eac_records e join public.students s on s.id = e.student_id
    join public.cohorts c on c.id = s.cohort_id where e.id = p_record
  ), scores as (
    select approved_bucket as bucket, sum(approved_points)::integer as points
    from public.submissions where eac_record_id = p_record and status = 'approved'
    group by approved_bucket
  ), totals as (
    select coalesce(sum(points), 0)::integer as total,
      coalesce(jsonb_object_agg(bucket, points) filter (where bucket is not null), '{}'::jsonb) as buckets
    from scores
  )
  select jsonb_build_object('policy', source.policy, 'total', totals.total, 'buckets', totals.buckets,
    'status', case
      when source.policy->'rule' is null or source.policy->'rule' = 'null'::jsonb
        or source.policy->'rule'->>'reviewNote' is not null then 'pending_policy'
      when totals.total >= (source.policy->'rule'->>'requiredTotal')::integer
        and not exists (select 1 from jsonb_each_text(source.policy->'rule'->'minimums') as m
          where coalesce((totals.buckets->>m.key)::integer, 0) < m.value::integer) then 'eligible'
      else 'active' end)
  from source cross join totals;
$$;
revoke all on function eac_private.record_progress(uuid) from public, anon, authenticated;

create function eac_private.is_programme_admin(p_programme uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.role_assignments
    where user_id = (select eac_private.current_app_user_id())
    and role = 'programme_admin' and programme_id = p_programme);
$$;
revoke all on function eac_private.is_programme_admin(uuid) from public, anon, authenticated;

create function public.admin_workspace(p_programme uuid, p_term uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'programmes', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name)
      order by p.name), '[]'::jsonb) from public.programmes p where eac_private.is_programme_admin(p.id)),
    'terms', (select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object(
      'programme_open', eac_private.programme_term_is_open(p_programme, t.id))
      order by t.starts_on desc, t.id), '[]'::jsonb)
      from public.terms t),
    'advisors', (select coalesce(jsonb_agg(to_jsonb(a) order by a.full_name, a.id), '[]'::jsonb)
      from (select distinct u.id, u.full_name from public.app_users u
        join public.role_assignments r on r.user_id = u.id and r.role = 'advisor'
        where r.programme_id is null or r.programme_id = p_programme) a),
    'roster', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'recordId', e.id, 'name', s.full_name, 'npm', s.npm,
      'email', s.email, 'year', c.admission_year,
      'status', case when e.status = 'finalized' then 'finalized' else assessment.progress->>'status' end,
      'advisorId', aa.advisor_user_id, 'approvedTotal', (assessment.progress->>'total')::integer
    ) order by s.npm), '[]'::jsonb)
      from public.students s join public.eac_records e on e.student_id = s.id
      join public.cohorts c on c.id = s.cohort_id
      left join public.advisor_assignments aa on aa.student_id = s.id and aa.term_id = p_term
      cross join lateral (select eac_private.record_progress(e.id) as progress) assessment
      where s.programme_id = p_programme),
    'queue', (select coalesce(jsonb_agg((to_jsonb(a) - 'eac_record_id') || jsonb_build_object(
      'npm', s.npm, 'student', s.full_name, 'catalogueTitle', ce.title, 'cataloguePoints', ce.points,
      'catalogueNote', ce.review_note,
      'evidence', (select coalesce(jsonb_agg(jsonb_build_object('id', ev.id, 'filename', ev.filename, 'kind', ev.kind)
        order by ev.attached_at, ev.id), '[]'::jsonb) from public.submission_evidence ev
        where ev.submission_id = a.id and ev.removed_at is null),
      'history', (select coalesce(jsonb_agg(jsonb_build_object('status', h.status,
        'note', h.note, 'occurredAt', h.occurred_at) order by h.id desc), '[]'::jsonb)
        from public.submission_history h where h.submission_id = a.id)
    ) order by (a.status = 'submitted') desc, a.updated_at desc), '[]'::jsonb)
      from public.submissions a join public.eac_records e on e.id = a.eac_record_id
      join public.students s on s.id = e.student_id
      left join public.catalogue_entries ce on ce.id = a.catalogue_entry_id
      where s.programme_id = p_programme and a.status <> 'draft'
        and (p_term is null or a.term_id = p_term))
  )
  where eac_private.is_programme_admin(p_programme);
$$;

create function public.eac_scope()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'programmes', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name)
      order by p.name), '[]'::jsonb) from public.programmes p where exists (
        select 1 from public.role_assignments r where r.user_id = eac_private.current_app_user_id()
        and r.role in ('programme_admin', 'deputy_dean', 'manager')
        and (r.programme_id = p.id or r.programme_id is null))),
    'terms', (select coalesce(jsonb_agg(to_jsonb(t) order by t.starts_on desc, t.id), '[]'::jsonb)
      from public.terms t)
  ) where eac_private.current_app_user_id() is not null;
$$;

create or replace function public.student_evidence_location(p_submission_id uuid, p_evidence_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('objectKey', ev.object_key, 'filename', ev.filename)
  from public.submission_evidence ev
  join public.submissions a on a.id = ev.submission_id
  join public.eac_records e on e.id = a.eac_record_id
  join public.students s on s.id = e.student_id
  where a.id = p_submission_id and ev.id = p_evidence_id and ev.removed_at is null
    and (a.eac_record_id = (select eac_private.own_student_eac())
      or (a.status <> 'draft' and eac_private.is_programme_admin(s.programme_id)));
$$;

create function public.review_eac_submission(p_submission uuid, p_decision jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  a public.submissions;
  e public.eac_records;
  s public.students;
  catalogue public.catalogue_entries;
  actor uuid := eac_private.current_app_user_id();
  outcome text := p_decision->>'decision';
  reason text := nullif(btrim(p_decision->>'reason'), '');
  policy_reference text := nullif(btrim(p_decision->>'policyReference'), '');
  awarded public.eac_credit_bucket;
  points integer;
begin
  select r.* into e from public.eac_records r
    join public.submissions x on x.eac_record_id = r.id
    join public.students y on y.id = r.student_id
    where x.id = p_submission and eac_private.is_programme_admin(y.programme_id)
    for update of r;
  if not found then return null; end if;
  select * into s from public.students where id = e.student_id;
  select * into a from public.submissions where id = p_submission;
  if a.status <> 'submitted' or e.status = 'finalized' then raise exception 'review_locked'; end if;
  if outcome is null or outcome not in ('approved', 'rejected', 'revision_requested')
    or reason is null or length(reason) > 1500 or length(policy_reference) > 240 then
    raise exception 'review_reason_required';
  end if;
  if outcome = 'approved' then
    select * into catalogue from public.catalogue_entries where id = a.catalogue_entry_id;
    awarded := coalesce((p_decision->>'bucket')::public.eac_credit_bucket, catalogue.bucket);
    points := coalesce((p_decision->>'points')::integer, catalogue.points);
    if awarded is null or points is null or points < 0 or points > 1000 then raise exception 'review_score_required'; end if;
    if (a.outside_catalogue or a.course_related or a.mbkm_related or a.multi_pillar
      or catalogue.review_note is not null or catalogue.id is null
      or awarded is distinct from catalogue.bucket or points is distinct from catalogue.points)
      and policy_reference is null then
      raise exception 'policy_reference_required';
    end if;
  end if;
  update public.submissions set status = outcome::public.submission_status,
    approved_bucket = awarded, approved_points = points, updated_at = now() where id = a.id;
  insert into public.submission_history (submission_id, status, actor_id, note, snapshot)
  values (a.id, outcome::public.submission_status, actor, reason,
    jsonb_build_object('policyReference', policy_reference, 'catalogue', to_jsonb(catalogue),
      'approvedBucket', awarded, 'approvedPoints', points));
  insert into eac_private.audit_events (actor_user_id, programme_id, cohort_id, term_id,
    action, resource_type, resource_id, outcome, rationale)
  values (actor, s.programme_id, s.cohort_id, a.term_id, 'submission.review', 'submission', a.id, outcome, reason);
  return a.id;
end;
$$;

create function public.manage_eac_roster(p_programme uuid, p_action text, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := eac_private.current_app_user_id();
  item jsonb;
  line integer := 0;
  id_user uuid;
  id_student uuid;
  id_term uuid;
  id_cohort uuid;
  id_advisor uuid;
  npm_value text;
  name_value text;
  email_value text;
  year_value integer;
begin
  if not eac_private.is_programme_admin(p_programme) then return null; end if;
  if p_action = 'import' then
    if p_input->'rows' is null or jsonb_typeof(p_input->'rows') <> 'array'
      or jsonb_array_length(p_input->'rows') not between 1 and 100 then raise exception 'invalid_roster'; end if;
    for item in select value from jsonb_array_elements(p_input->'rows') loop
      line := line + 1;
      begin
        npm_value := btrim(item->>'npm');
        name_value := btrim(item->>'name');
        email_value := lower(btrim(item->>'email'));
        year_value := (item->>'year')::integer;
        if npm_value is null or npm_value !~ '^[A-Za-z0-9-]{3,30}$'
          or name_value is null or length(name_value) not between 1 and 150
          or email_value is null or length(email_value) > 254 or email_value !~ '^[^@[:space:]]+@unpar[.]ac[.]id$'
          or year_value is null or year_value not between 1900 and 2200 then
          raise exception 'invalid_roster_row';
        end if;
        insert into public.cohorts (programme_id, admission_year) values (p_programme, year_value)
        on conflict (programme_id, admission_year) do nothing;
        select id into id_cohort from public.cohorts where programme_id = p_programme and admission_year = year_value;
        insert into public.app_users (email, full_name) values (email_value, name_value)
        on conflict (email) do nothing;
        select id into id_user from public.app_users where email = email_value;
        insert into public.students (user_id, npm, full_name, email, programme_id, cohort_id)
        values (id_user, npm_value, name_value, email_value, p_programme, id_cohort) returning id into id_student;
        insert into public.role_assignments (user_id, role, programme_id) values (id_user, 'student', p_programme)
        on conflict do nothing;
        insert into public.eac_records (student_id) values (id_student);
      exception when unique_violation then
        raise exception 'roster_duplicate:%', line;
      when invalid_text_representation or numeric_value_out_of_range or raise_exception then
        raise exception 'roster_invalid:%', line;
      end;
    end loop;
  elsif p_action = 'assign' then
    id_student := (p_input->>'studentId')::uuid;
    id_term := (p_input->>'termId')::uuid;
    id_advisor := (p_input->>'advisorId')::uuid;
    if not exists (select 1 from public.students where id = id_student and programme_id = p_programme)
      or not eac_private.programme_term_is_open(p_programme, id_term)
      or not exists(select 1 from public.role_assignments where user_id = id_advisor and role = 'advisor'
        and (programme_id is null or programme_id = p_programme)) then raise exception 'invalid_assignment'; end if;
    insert into public.advisor_assignments (student_id, term_id, advisor_user_id)
    values (id_student, id_term, id_advisor) on conflict (student_id, term_id)
    do update set advisor_user_id = excluded.advisor_user_id;
  elsif p_action = 'term' then
    id_term := (p_input->>'termId')::uuid;
    perform 1 from public.terms where id = id_term for update;
    if not found or jsonb_typeof(p_input->'open') is distinct from 'boolean' then raise exception 'invalid_term'; end if;
    insert into public.programme_term_access (programme_id, term_id, is_open)
    values (p_programme, id_term, (p_input->>'open')::boolean)
    on conflict (programme_id, term_id) do update set is_open = excluded.is_open;
  else raise exception 'invalid_command'; end if;

  insert into eac_private.audit_events (actor_user_id, programme_id, term_id,
    action, resource_type, resource_id, outcome)
  values (actor, p_programme, id_term, 'roster.' || p_action, 'roster', id_student, 'succeeded');
  return jsonb_build_object('count', line, 'id', id_student);
end;
$$;

revoke all on function public.admin_workspace(uuid, uuid), public.eac_scope(),
  public.review_eac_submission(uuid, jsonb), public.manage_eac_roster(uuid, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.admin_workspace(uuid, uuid), public.eac_scope(),
  public.review_eac_submission(uuid, jsonb), public.manage_eac_roster(uuid, text, jsonb) to authenticated;
