create table eac_private.audit_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid references public.app_users (id),
  occurred_at timestamptz not null default now(),
  programme_id uuid references public.programmes (id),
  cohort_id uuid,
  term_id uuid references public.terms (id),
  action text not null check (btrim(action) <> ''),
  resource_type text not null check (btrim(resource_type) <> ''),
  resource_id uuid,
  outcome text not null check (btrim(outcome) <> ''),
  rationale text,
  check (cohort_id is null or programme_id is not null),
  foreign key (programme_id, cohort_id)
    references public.cohorts (programme_id, id)
);

alter table eac_private.audit_events enable row level security;

create function eac_private.prevent_audit_rewrite()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Audit history is append only' using errcode = '55000';
end;
$$;

create trigger audit_events_append_only
before update or delete or truncate on eac_private.audit_events
for each statement execute function eac_private.prevent_audit_rewrite();
