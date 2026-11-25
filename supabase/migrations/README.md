# Supabase migrations

T1 reserves `eac_private` for internal database objects. T2 adds the domain
schema. Apply timestamped SQL migrations in filename order to recreate a
fresh database.

The T1 integration test applies these migrations to an isolated PGlite
instance. Supabase services and their platform-specific policies need their
own integration checks when introduced.
