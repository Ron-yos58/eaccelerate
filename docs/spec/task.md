# EACcelerate — Implementation Task Graph

## Conventions

- Each task is complete only with automated tests appropriate to its boundary.
- Dependencies are explicit; tasks without unmet dependencies form the implementation frontier.
- No production Google Workspace credential, real student data, or email sending is required for local completion.

## T1 — Application foundation

Create the TypeScript full-stack application, environment validation, linting, formatting, test runner, database migrations, and local development instructions.

**Depends on:** none  
**Done when:** a new developer can run the Next.js App Router application with Tailwind CSS and automated tests against an isolated local PostgreSQL-compatible database, with environment validation, migration location, and setup instructions documented.

## T2 — Core domain schema and audit

Implement database schema/migrations for users, roles, programmes, cohorts, terms, students, advisor assignments, EAC records, audit events, and seed fixtures.

**Depends on:** T1  
**Done when:** programme/cohort/student constraints and audit-event persistence are integration tested.

## T3 — Authentication and authorization

Implement local development identity plus production identity adapter boundary, sessions, role assignment, and server-side scope authorization.

**Depends on:** T2  
**Done when:** unauthenticated, cross-student, cross-programme Admin, and unassigned Advisor requests are rejected in automated tests.

## T4 — Policy and catalogue engine

Implement policy versions, cohort rules, catalogue entries, effective-date selection, and the pure eligibility evaluator.

**Depends on:** T2  
**Done when:** catalogue and cohort rules are traceable to the official ENGAGE guide/Dean's Decree; 2021–2025 confirmed rules, one-point/pillar shortfalls, and incomplete-policy outcomes are tested.

## T5 — Student record and submission workflow

Implement student dashboard, draft activity form, evidence metadata/storage adapter, submission lifecycle, revision flow, and submission history.

**Depends on:** T3, T4  
**Done when:** a student can create, submit, revise, and view only their own submission in an end-to-end test.

## T6 — Admin review workflow

Implement Admin scope selector, review queues, approval/rejection/revision actions, rationale capture, policy-review flags, and audit output.

**Depends on:** T3, T4, T5  
**Done when:** only an authorised Admin can approve a submission and that decision recalculates the student view.

## T7 — Operations and roster management

Implement Admin roster creation/import validation, Advisor assignments, active-term management, and actionable invalid/duplicate-data reporting.

**Depends on:** T3  
**Done when:** invalid imports cannot create partial data and valid roster data creates one EAC record per student.

## T8 — Finalisation and immutable documents

Implement finalisation/reopen authorization, record lock, document-number allocation, preview, immutable PDF snapshot, archive adapter, and search.

**Depends on:** T3, T4, T6  
**Done when:** preview sends nothing; publication produces one searchable document; reopening preserves document/audit history; duplicate number is impossible.

## T9 — Outbox, email, and resumable jobs

Implement outbox events, mail adapter, batch job/item model, retry policy, and batch result UI.

**Depends on:** T3, T8  
**Done when:** simulated failure followed by retry does not duplicate documents or notifications and shows each item outcome.

## T10 — Advisor recap and semester reports

Implement Advisor-scoped dashboard, term recap generation, Admin report preparation, Deputy Dean verification/approval, and archive references.

**Depends on:** T3, T6, T8, T9  
**Done when:** recap contains all and only assigned advisees and report approval is role-scoped.

## T11 — Aggregate analytics

Implement approved manager aggregates, aggregation thresholds, and non-identifying stakeholder presentation.

**Depends on:** T3, T6  
**Done when:** managers see allowed aggregates and security tests prove no personal record or identifying drill-down is exposed.

## T12 — Full acceptance seam and hardening

Automate the student-to-document-to-advisor-recap journey, integration failure/retry, accessibility checks for core flows, and deployment/runbook documentation.

**Depends on:** T5, T6, T7, T8, T9, T10, T11  
**Done when:** the acceptance seam in `requirements.md` passes entirely with isolated fixtures and the production decision checklist is documented.

## Recommended delivery increments

1. **Internal MVP:** T1–T7. Student submission, Admin review, and correct policy calculation.
2. **Official-document release:** T8–T10. Finalisation, PDFs, notifications, advisor recap, and semester approval.
3. **Governed insight release:** T11–T12. Aggregate analytics, end-to-end hardening, and operational readiness.
