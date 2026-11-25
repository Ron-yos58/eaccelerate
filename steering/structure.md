# Structure Steering — EACcelerate

Bangun aplikasi sebagai modular monolith TypeScript. Pisahkan domain EAC dari framework, database, dan Google Workspace supaya aturan bisnis dapat diuji tanpa layanan eksternal.

## Module boundaries

| Module | Owns |
| --- | --- |
| Identity and access | Session, user profile, role assignment, scope authorization. |
| Academic scope | Programme, cohort, term, student, and Dosen Wali assignment. |
| Policy and catalogue | Versioned policy, cohort rules, catalogue entries, and eligibility evaluation. |
| Submission | Activity draft, evidence metadata, review lifecycle, and decision history. |
| Record finalisation | EAC record state, locking, reopening, and final snapshot. |
| Documents | Document numbering, preview, issued PDF snapshot, and archive reference. |
| Operations | Batch jobs/items, retry, outbox events, and operational status. |
| Reporting | Advisor recap, Deputy Dean reports, and approved aggregate analytics. |
| Audit | Immutable sensitive-action events. |

## Dependency direction

```text
UI / API routes
      ↓
Application use cases
      ↓
Domain modules
      ↓
Repository and integration interfaces
      ↓
Supabase / Google adapters
```

The domain layer never imports a UI framework, Supabase client, Google SDK, or environment variables. Application use cases own transactions and authorization checks. Adapters implement interfaces defined by the application/domain boundary.

## State ownership

- `Submission` owns the student activity review lifecycle.
- `EacRecord` owns eligibility/finalisation lifecycle.
- `PolicyVersion` owns the requirements used to evaluate a cohort; it is snapshotted when a record is finalised.
- `Document` owns issued artifacts and document-number history; issued documents are immutable.
- `BatchJob` owns resumability; `OutboxEvent` owns idempotent external side effects.

## Structural rules

- Keep server authorization at every use-case entry point; UI visibility is not authorization.
- Keep state transitions explicit and validated in one domain module.
- Persist decision-critical snapshots rather than recomputing historical outcomes from mutable catalogue/policy data.
- Put Google/Supabase-specific logic behind adapters, never inside policy or state-transition logic.
- Put tests at the highest seam that proves user-visible behavior; use isolated adapters for external services.

For entity detail and workflow state, consult `docs/spec/design.md`.
