-- Fictional data for local development and automated tests.
insert into public.programmes (code, name) values
  ('TI', 'Teknik Industri'),
  ('TK', 'Teknik Kimia'),
  ('TM', 'Teknik Mekatronika');

insert into public.cohorts (programme_id, admission_year)
select id, 2025 from public.programmes where code in ('TI', 'TK', 'TM');

insert into public.terms (code, starts_on, ends_on, is_active)
values ('TEST-TERM', '2026-08-01', '2026-12-31', true);

insert into public.app_users (email, full_name) values
  ('admin-ti@example.test', 'Admin Uji TI'),
  ('advisor-ti@example.test', 'Dosen Wali Uji TI'),
  ('advisor-tk@example.test', 'Dosen Wali Uji TK'),
  ('student-ti@example.test', 'Mahasiswa Uji TI'),
  ('student-tk@example.test', 'Mahasiswa Uji TK'),
  ('deputy-dean@example.test', 'Deputi Dekan Uji'),
  ('manager@example.test', 'Pengelola Uji');

insert into public.role_assignments (user_id, role, programme_id)
select u.id, f.role::public.app_role, p.id
from (values
  ('admin-ti@example.test', 'programme_admin', 'TI'),
  ('advisor-ti@example.test', 'advisor', null),
  ('advisor-tk@example.test', 'advisor', null),
  ('student-ti@example.test', 'student', null),
  ('student-tk@example.test', 'student', null),
  ('deputy-dean@example.test', 'deputy_dean', null),
  ('manager@example.test', 'manager', null)
) as f(email, role, programme)
join public.app_users u on u.email = f.email
left join public.programmes p on p.code = f.programme;

insert into public.students (user_id, npm, full_name, email, programme_id, cohort_id)
select u.id, f.npm, u.full_name, u.email, p.id, c.id
from (values
  ('TEST-001', 'student-ti@example.test', 'TI'),
  ('TEST-002', 'student-tk@example.test', 'TK')
) as f(npm, email, programme)
join public.app_users u on u.email = f.email
join public.programmes p on p.code = f.programme
join public.cohorts c on c.programme_id = p.id and c.admission_year = 2025;

insert into public.advisor_assignments (student_id, term_id, advisor_user_id)
select s.id, t.id, u.id
from (values
  ('TEST-001', 'advisor-ti@example.test'),
  ('TEST-002', 'advisor-tk@example.test')
) as f(npm, advisor_email)
join public.students s on s.npm = f.npm
join public.app_users u on u.email = f.advisor_email
join public.terms t on t.code = 'TEST-TERM';

insert into public.eac_records (student_id)
select id from public.students where npm in ('TEST-001', 'TEST-002');
