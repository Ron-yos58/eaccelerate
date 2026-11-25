# EACcelerate — Design

## 1. Architecture

Build a TypeScript full-stack web application with a server-rendered web UI, JSON/HTTP application API, relational database, and background-job worker. The deployment may use Google Workspace for institutional login, file storage, PDF templating, and email, behind application-owned adapters.

```
Browser
  │ authenticated requests
Web application ── Domain services ── Relational database
  │                     │
  │                     ├─ Job/outbox worker ── Mail adapter
  │                     ├─ Document adapter ── PDF/archive storage
  │                     └─ Evidence adapter ── Drive/object storage
  └─ Role-scoped dashboards
```

The domain service is the authority for permissions, policy evaluation, state transitions, and document publication. The UI never decides whether a record is eligible or a user is permitted.

## 2. Domain model

### Core records

- `User`: authenticated person and role membership.
- `Programme`, `Cohort`, `Term`: operating scope.
- `Student`: NPM, contact, programme, cohort, and assigned Academic Advisor.
- `EacRecord`: student progress state, selected policy version, finalisation state.
- `PolicyVersion` and `CohortRule`: versioned eligibility requirements and completeness state.
- `CatalogueEntry`: versioned recognised activity and scoring/evidence conditions.
- `Submission`: student activity, evidence metadata, state, flags, requested scoring, and review snapshot.
- `ReviewDecision`: decision, rationale, approved points/pillar, reviewer, and timestamp.
- `Evidence`: storage reference and safe metadata; file bytes are not stored in the primary database.
- `Document`: immutable issued-PDF snapshot, unique document number, archive reference, delivery state, and supersession link.
- `BatchJob` and `BatchItem`: resumable asynchronous operation and per-student result.
- `OutboxEvent`: idempotent notification/document-delivery event.
- `AuditEvent`: immutable record of sensitive mutation or access.

## 3. State machines

### Submission

`draft → submitted → approved | rejected | revision_requested`

`revision_requested → submitted`

Once an EAC record is finalised, included approved submissions become `locked`. Reopening the record restores controlled operational access without deleting previous decisions.

### EAC record

`active → eligible | pending_policy`

`eligible → finalized`

`finalized → reopened → active | eligible | pending_policy`

Eligibility is derived after every approved/revised decision; it is not manually editable.

### Batch item

`queued → running → succeeded | failed | skipped`

Retries select only `queued` or explicitly retryable `failed` items. A unique idempotency key prevents repeated delivery side effects.

## 4. Policy evaluation

1. Load the effective, complete policy version for the student cohort and term.
2. If absent/incomplete, return `pending_policy` and explain the missing rule.
3. Sum only approved, non-superseded submission scores by approved pillar.
4. Apply total requirement and any pillar minima.
5. Return total, pillar totals, each shortfall, rule version, and `active` or `eligible` result.

The policy evaluator is a pure domain component with fixture-based tests. Course/MBKM/multi-pillar flags block automatic approval unless an Admin records an authorised decision.

The source data for a policy version and catalogue seed is the official ENGAGE guide and its attached Dean's Decree. The application stores a versioned, attributable representation of that source for execution and audit; it must not invent scores or eligibility rules where the guide or an authorised follow-up policy is silent.

## 5. Authorization

An `AuthorizationService` receives user, action, and resource scope. It enforces:

- Student owns the record/submission.
- Admin role includes the resource programme.
- Advisor assignment includes the student.
- Deputy Dean/report approver is assigned to the report scope.
- Aggregation consumers obtain only pre-approved, non-identifying aggregates.

Every server action and API endpoint calls this service before returning or mutating sensitive data.

## 6. Integrations

Define adapters for `IdentityProvider`, `EvidenceStore`, `DocumentRenderer`, `ArchiveStore`, and `MailService`.

- Development/test adapters use local or isolated resources and capture sent mail/documents.
- Production adapters can use Google Workspace APIs after credentials, ownership, retention, and access policy are approved.
- PDF preview renders an unissued artifact and has no delivery event.
- PDF publication writes the immutable snapshot, allocates the document number transactionally, archives it, then writes an outbox event.

## 7. UI areas

- Student: dashboard, submission list, activity form, evidence upload, submission detail/history, official documents.
- Admin: scope selector, student roster, catalogue/policy administration, review queue, student record, finalisation queue, documents, batches, reports, audit viewer.
- Advisor: assigned-advisee dashboard and generated term recap.
- Manager: aggregate dashboards.
- Deputy Dean: report verification and approval.

## 8. Data integrity and privacy

- Use database transactions for approval, finalisation, policy snapshot, document numbering, and batch state transitions.
- Store immutable copies of decision-critical catalogue/policy values on the reviewed record/document snapshot.
- Never place personal data in external aggregate dashboards or notification subjects where it is not necessary.
- Restrict evidence links to server-authorised access; do not expose permanent public file URLs.
- Implement retention/deletion only after institutional policy is approved; until then preserve audit and document history.

## 9. Testing strategy

- Unit tests: policy evaluator, state transitions, authorization, idempotency, document-number allocation.
- Integration tests: database transactions and adapter contracts.
- End-to-end tests: the acceptance seam in `requirements.md`, run with isolated test accounts and fake Workspace adapters.
- Security tests: cross-student access, cross-programme Admin access, Advisor scope, and aggregate privacy.

## 10. Decisions required before production

- Login provider and eligible institutional account rules.
- Current policy/SK version, SIAP/FYE handling, post-2025 rules, age of evidence, MBKM/multi-pillar rules, and finalisation reopening authority.
- Approved storage, email sender, document template, retention, and external analytics policy.
