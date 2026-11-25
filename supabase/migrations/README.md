# Supabase migrations

Apply timestamped SQL migrations in filename order to recreate a fresh
database. T2 adds academic scope, user profiles, role and advisor
assignments, student EAC records, and append-only audit events in
`eac_private`.

The integration tests apply the migrations and the fictional fixtures in
[`supabase/seed.sql`](../seed.sql) to isolated PGlite databases. Load that seed
only in disposable development or test databases. It contains no UNPAR
accounts or EAC policy rules.

T3 binds profiles to verified Supabase Auth identities. Read policies scope
the current profile, assigned roles, and permitted student details. The test
database supplies simulated Auth claims. A hosted project uses its own
Supabase Auth schema and verified Google identities.

T4 loads the handbook version, cohort rules, and catalogue entries from
Tables 1–5 as versioned policy data. It records the Dean's Decree and printed
page references. Update institutional policy by adding a sourced version,
leaving prior versions available for historical decisions. The 2025 rule
keeps a review note until SIAP and FYE treatment is confirmed.

T5 adds student submissions, private evidence metadata and the
`evidence` storage bucket. Student route handlers validate files and store
them privately. The database serializes changes by EAC record and snapshots
each submission and its evidence when sent. Local tests simulate Storage
metadata and keep file contents in memory.

T6–T11 add scoped review and roster management, immutable finalisation
snapshots, archive and notification jobs, advisor recaps, semester report
approval, and aggregates with small-group suppression. Use the
[pilot runbook](../../docs/spec/pilot-runbook.md) for verification and recovery.
