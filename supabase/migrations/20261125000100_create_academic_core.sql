create type public.app_role as enum (
  'student', 'programme_admin', 'advisor', 'deputy_dean', 'manager'
);

create type public.eac_record_status as enum (
  'active', 'eligible', 'pending_policy', 'finalized', 'reopened'
);

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email <> '' and email = lower(btrim(email))),
  full_name text not null check (btrim(full_name) <> ''),
  created_at timestamptz not null default now()
);

create table public.programmes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (btrim(code) <> ''),
  name text not null check (btrim(name) <> '')
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.programmes (id),
  admission_year integer not null check (admission_year > 0),
  unique (programme_id, admission_year),
  unique (programme_id, id)
);

create table public.terms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (btrim(code) <> ''),
  starts_on date not null,
  ends_on date not null,
  is_active boolean not null default false,
  check (starts_on <= ends_on)
);

create table public.role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id),
  role public.app_role not null,
  programme_id uuid references public.programmes (id),
  check (role <> 'programme_admin' or programme_id is not null),
  unique nulls not distinct (user_id, role, programme_id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.app_users (id),
  npm text not null unique check (npm <> '' and npm = btrim(npm)),
  full_name text not null check (btrim(full_name) <> ''),
  email text not null check (email <> '' and email = lower(btrim(email))),
  programme_id uuid not null,
  cohort_id uuid not null,
  foreign key (programme_id, cohort_id) references public.cohorts (programme_id, id)
);

create table public.advisor_assignments (
  student_id uuid not null references public.students (id),
  term_id uuid not null references public.terms (id),
  advisor_user_id uuid not null references public.app_users (id),
  primary key (student_id, term_id)
);

create table public.eac_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.students (id),
  status public.eac_record_status not null default 'active',
  created_at timestamptz not null default now()
);

create index students_programme_cohort_idx on public.students (programme_id, cohort_id);
create index advisor_assignments_advisor_term_idx
  on public.advisor_assignments (advisor_user_id, term_id);

-- Access stays closed until T3 installs policies for the authenticated roles.
alter table public.app_users enable row level security;
alter table public.programmes enable row level security;
alter table public.cohorts enable row level security;
alter table public.terms enable row level security;
alter table public.role_assignments enable row level security;
alter table public.students enable row level security;
alter table public.advisor_assignments enable row level security;
alter table public.eac_records enable row level security;
