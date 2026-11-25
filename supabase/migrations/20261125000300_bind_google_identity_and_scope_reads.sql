alter table public.app_users
  add column auth_user_id uuid unique references auth.users (id);

-- Use Auth-managed identity data. User-editable metadata is not proof of identity.
create function eac_private.verified_google_email()
returns text
language sql stable security definer
set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and lower(u.email) ~ '^[^@[:space:]]+@unpar[.]ac[.]id$'
    and auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb
    and exists (
      select 1 from auth.identities i
      where i.user_id = u.id and i.provider = 'google'
        and i.identity_data->>'email_verified' = 'true'
        and lower(i.identity_data->>'email') = lower(u.email)
    );
$$;

create function eac_private.current_app_user_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select u.id from public.app_users u
  where u.auth_user_id = (select auth.uid())
    and u.email = (select eac_private.verified_google_email())
    and exists (select 1 from public.role_assignments r where r.user_id = u.id);
$$;

create function public.claim_app_profile()
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  profile_id uuid;
begin
  profile_id := eac_private.current_app_user_id();
  if profile_id is not null then
    return profile_id;
  end if;

  update public.app_users u
  set auth_user_id = auth.uid()
  where u.auth_user_id is null
    and u.email = eac_private.verified_google_email()
    and exists (select 1 from public.role_assignments r where r.user_id = u.id)
  returning u.id into profile_id;
  return profile_id;
end;
$$;

create function eac_private.may_read_student(
  student_ref uuid, student_user uuid, student_programme uuid
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.role_assignments r
    where r.user_id = (select eac_private.current_app_user_id())
      and (
        (
          r.role = 'student' and r.user_id = student_user
          and (r.programme_id is null or r.programme_id = student_programme)
        )
        or (r.role = 'programme_admin' and r.programme_id = student_programme)
        or (
          r.role = 'advisor'
          and (r.programme_id is null or r.programme_id = student_programme)
          and exists (
            select 1 from public.advisor_assignments a
            join public.terms t on t.id = a.term_id and t.is_active
            where a.student_id = student_ref and a.advisor_user_id = r.user_id
          )
        )
      )
  );
$$;

revoke all on function eac_private.verified_google_email() from public, anon, authenticated;
revoke all on function eac_private.current_app_user_id() from public, anon, authenticated;
revoke all on function eac_private.may_read_student(uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.claim_app_profile() from public, anon, authenticated;
grant usage on schema eac_private to authenticated;
grant execute on function eac_private.current_app_user_id(),
  eac_private.may_read_student(uuid, uuid, uuid), public.claim_app_profile() to authenticated;

revoke all on public.app_users, public.role_assignments, public.students
  from public, anon, authenticated;
grant select (id, full_name) on public.app_users to authenticated;
grant select (role, programme_id) on public.role_assignments to authenticated;
grant select (id, npm, full_name, programme_id, cohort_id) on public.students to authenticated;

create policy read_own_app_profile on public.app_users
for select to authenticated using (id = (select eac_private.current_app_user_id()));

create policy read_own_role_assignments on public.role_assignments
for select to authenticated using (user_id = (select eac_private.current_app_user_id()));

create policy read_students_in_scope on public.students
for select to authenticated using (eac_private.may_read_student(id, user_id, programme_id));
