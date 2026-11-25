create type public.eac_credit_bucket as enum (
  'siap', 'fye', 'intellectual', 'leadership', 'social', 'competitive'
);

create table public.policy_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique check (btrim(version) <> ''),
  effective_from date not null unique,
  source_decree text not null check (btrim(source_decree) <> ''),
  evidence_guidance text not null check (btrim(evidence_guidance) <> ''),
  review_guidance text not null check (btrim(review_guidance) <> '')
);

create table public.cohort_rules (
  policy_version_id uuid not null references public.policy_versions (id),
  admission_year integer not null check (admission_year > 0),
  required_total integer not null check (required_total > 0),
  review_note text check (btrim(review_note) <> ''),
  source_page integer not null check (source_page > 0),
  primary key (policy_version_id, admission_year)
);

create table public.cohort_credit_minimums (
  policy_version_id uuid not null,
  admission_year integer not null,
  bucket public.eac_credit_bucket not null,
  required_points integer not null check (required_points > 0),
  primary key (policy_version_id, admission_year, bucket),
  foreign key (policy_version_id, admission_year)
    references public.cohort_rules (policy_version_id, admission_year)
);

create table public.catalogue_entries (
  id uuid primary key default gen_random_uuid(),
  policy_version_id uuid not null references public.policy_versions (id),
  bucket public.eac_credit_bucket not null,
  title text not null check (btrim(title) <> ''),
  points integer not null check (points > 0),
  source_table integer not null check (source_table > 0),
  source_row integer not null check (source_row > 0),
  source_page integer not null check (source_page > 0),
  review_note text check (btrim(review_note) <> ''),
  unique (policy_version_id, source_table, source_row)
);

alter table public.policy_versions enable row level security;
alter table public.cohort_rules enable row level security;
alter table public.cohort_credit_minimums enable row level security;
alter table public.catalogue_entries enable row level security;

revoke all on public.policy_versions, public.cohort_rules,
  public.cohort_credit_minimums, public.catalogue_entries from public, anon, authenticated;
grant select on public.policy_versions, public.cohort_rules,
  public.cohort_credit_minimums, public.catalogue_entries to authenticated;

create policy read_policy_versions on public.policy_versions
for select to authenticated using ((select eac_private.current_app_user_id()) is not null);

create policy read_cohort_rules on public.cohort_rules
for select to authenticated using ((select eac_private.current_app_user_id()) is not null);

create policy read_credit_minimums on public.cohort_credit_minimums
for select to authenticated using ((select eac_private.current_app_user_id()) is not null);

create policy read_catalogue_entries on public.catalogue_entries
for select to authenticated using ((select eac_private.current_app_user_id()) is not null);

create function public.read_eac_policy(p_admission_year integer, p_as_of date)
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  with effective as (
    select * from public.policy_versions
    where effective_from <= p_as_of
    order by effective_from desc limit 1
  )
  select jsonb_build_object(
    'id', v.id, 'version', v.version, 'effectiveFrom', v.effective_from,
    'sourceDecree', v.source_decree,
    'evidenceGuidance', v.evidence_guidance, 'reviewGuidance', v.review_guidance,
    'rule', case when r.admission_year is not null then jsonb_build_object(
      'requiredTotal', r.required_total, 'reviewNote', r.review_note, 'sourcePage', r.source_page,
      'minimums', coalesce((
        select jsonb_object_agg(m.bucket, m.required_points)
        from public.cohort_credit_minimums m
        where m.policy_version_id = r.policy_version_id and m.admission_year = r.admission_year
      ), '{}'::jsonb)
    ) end
  )
  from effective v
  left join public.cohort_rules r on r.policy_version_id = v.id
    and r.admission_year = p_admission_year;
$$;

revoke all on function public.read_eac_policy(integer, date) from public, anon, authenticated;
grant execute on function public.read_eac_policy(integer, date) to authenticated;

-- Bab 3, printed pages 4–5, and Bab 5, printed page 8.
insert into public.policy_versions
  (id, version, effective_from, source_decree, evidence_guidance, review_guidance)
values ('50000000-0000-4000-8000-000000000001', 'ENGAGE-2025-v1.0',
  '2025-11-01', 'III/FTR-SKD/2025-11/012',
  'Sertakan bukti resmi. Sertifikat harus dari lembaga kredibel. Untuk kegiatan internal UNPAR, sertifikat ditandatangani pejabat DITMAWA, fakultas, atau program studi. Untuk penyelenggara di luar naungan UNPAR, sertakan juga dokumentasi foto atau publikasi media massa yang sesuai.',
  'Kegiatan yang tidak menginduk pada mata kuliah dapat diapresiasi pada pilar yang berkesesuaian. Hindari apresiasi ganda untuk kegiatan MBKM atau MBKM Berdampak yang telah dikonversi secara akademik, kecuali prestasi kejuaraan dan kegiatan terkait artikel ilmiah. Aktivitas di luar pedoman menunggu kebijakan Dekan.');

-- Bab 3, printed page 4. Older cohorts have no per-pillar minima.
insert into public.cohort_rules
  (policy_version_id, admission_year, required_total, review_note, source_page)
select v.id, r.admission_year, r.total, r.review_note, 4
from public.policy_versions v
cross join (values
  (2021, 23, null),
  (2022, 23, null),
  (2023, 35, null),
  (2024, 52, null),
  (2025, 70, 'Perlu konfirmasi penerapan SIAP dan FYE untuk angkatan 2025.')
) as r(admission_year, total, review_note)
where v.version = 'ENGAGE-2025-v1.0';

insert into public.cohort_credit_minimums
  (policy_version_id, admission_year, bucket, required_points)
select id, 2025, m.bucket::public.eac_credit_bucket, m.points
from public.policy_versions
cross join (values
  ('intellectual', 10), ('leadership', 10), ('social', 15), ('competitive', 15)
) as m(bucket, points)
where version = 'ENGAGE-2025-v1.0';
