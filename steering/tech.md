# Technology Steering — EACcelerate

## Approved baseline

| Concern | Technology | Intended use |
| --- | --- | --- |
| Language | TypeScript | End-to-end type safety. |
| Web application | Next.js | Server-rendered UI, route handlers/server actions, and deployment. |
| Styling | Tailwind CSS | Responsive application UI. |
| Database | Supabase PostgreSQL | Transactional EAC data, migrations, and reporting queries. |
| Authentication | Supabase Auth + Google OAuth | Restrict sign-in to verified `@unpar.ac.id` identities. |
| Data access protection | Supabase RLS plus backend authorization | Row-level protection and action-level business authorization. |
| Files | Supabase Storage private buckets | Evidence, preview, and official-document artifacts. |
| Notification | Outbox/worker + Google Workspace mail adapter | Reliable and idempotent email delivery. |
| Documents | Server-side renderer + archive adapter | Preview and immutable official PDF snapshots. |
| Test stack | Unit + integration + end-to-end tests | Policy, authorization, state, and user workflow proof. |

## Security baseline

- Require verified Google identity with domain `unpar.ac.id` before an application session is accepted.
- Store Supabase service-role, Google OAuth, and mail credentials only in server-side environment variables.
- Enable RLS for every application table and storage bucket; write explicit policies for every actor/resource path.
- Treat access to evidence and official PDFs as an authorized server action; use short-lived signed access when a direct URL is necessary.
- Use database transactions for approval, finalisation, document numbering, and batch-item state changes.
- Write an audit event for sensitive action outcomes.

## Integration discipline

- Develop with local/fake adapters; no real student data or production email in test environments.
- Use Context7 when implementing framework, Supabase, OAuth, or Google API details that may have changed.
- Keep Google Workspace integration optional behind adapters: Google identity is required, Gmail/Drive/Docs are activated only after UNPAR approves ownership and policy.
- Add an idempotency key before calling any mail, Drive, or PDF side effect.

## Quality bar

- Type check, lint, and relevant tests pass before a task is complete.
- New behavior begins with an external behavior test wherever practical.
- A change to data state, access, or external integration updates the relevant spec document before code.

For architecture/production decisions, consult `docs/spec/blueprint.md`; for implementation dependencies, consult `docs/spec/task.md`.
