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

### T2 database contract

- An application user has a stable ID and a unique normalized email. A student can be enrolled before a user account is linked. T3 supplies the external identity binding and checks institutional accounts.
- A cohort belongs to one programme and is unique by admission year within it. A student has a unique NPM and must belong to a cohort in their stated programme. An EAC record is unique per student enrollment and spans terms.
- Terms are faculty-wide. Each student can have one Dosen Wali per term, with past assignments preserved. Programme Admin assignments require an explicit programme.
- Audit events store the actor where known, timestamp, scope, action, outcome, and optional rationale. The database stores them in a private schema and rejects updates, deletes, and truncation. Application tables begin with row level security enabled. T3 adds access policies.

## 3. State machines

### Submission

`draft → submitted → approved | rejected | revision_requested`

`revision_requested → submitted`

Once an EAC record is finalised, included approved submissions become `locked`. Reopening the record restores controlled operational access without deleting previous decisions.

### T5 student submission contract

- A student creates a draft for their own EAC record and selects an active term. They can edit drafts and submissions returned for revision. The database checks ownership, term state, record lock, and allowed transitions before each mutation.
- To submit, provide the date, title, description, role, level, pillar and either a matching entry from the effective catalogue or an explicit outside catalogue declaration. Duration and result can be entered when applicable. Course, MBKM, multiple pillar, and outside catalogue flags are saved for manual review.
- Internal activities need at least one piece of evidence. Activities outside UNPAR also require both a certificate and supporting documentation. The reviewer later verifies the substance and credibility of the files. Submission does not award points.
- Store files privately under generated keys and record metadata in the database. Accept PDF, JPG, and PNG up to 3 MiB per file. Serve downloads after an ownership check. Removing a file from an editable submission preserves the bytes and metadata for prior submission history.
- Keep a snapshot of each sent submission and its attached evidence. When Admin review returns a submission, the student sees the reason and can edit and send it again. T6 supplies the Admin review action.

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

### T4 policy contract

- Select the latest policy whose effective date is on or before the requested evaluation date. The caller supplies the date for the selected term. A missing cohort in the selected version stays pending rather than falling back to an older version.
- The v1.0 guide takes effect on 1 November 2025. Its 2025 rule preserves the 70-point total and four pillar minima, but stays pending until the treatment of SIAP and FYE for that cohort is confirmed. Display known totals and shortfalls even when eligibility stays pending.
- Catalogue entries retain their source table and printed page. SIAP and FYE use separate first-year credit buckets. The guide's catalogue may guide review without awarding points or inferring how to resolve ambiguous rows, exceptions, or evidence.

## 5. Authorization

An `AuthorizationService` receives user, action, and resource scope. It enforces:

- Student owns the record/submission.
- Admin role includes the resource programme.
- Advisor assignment includes the student.
- Deputy Dean/report approver is assigned to the report scope.
- Aggregation consumers obtain only pre-approved, non-identifying aggregates.

Every server action and API endpoint calls this service before returning or mutating sensitive data.

### T3 access contract

- Supabase exchanges the Google OAuth code on the server. An authenticated Google session can bind to a pre-provisioned profile with the same verified `@unpar.ac.id` address and at least one assigned role. The binding uses the Supabase user UUID and cannot be reassigned through login.
- Protected server routes read live assignments and query with the caller's session. Row level security serves the same scoped read when the Supabase API is called directly. The student detail route returns 401 without an application session and 404 for inaccessible or missing students.
- A student sees their own record, Admin Prodi sees their assigned programmes, and Dosen Wali sees assigned advisees in active terms. Other roles receive no individual student access through this route. T3 adds read access only. It does not grant client writes to role, roster, EAC, or audit data.
- Explicit local mode uses fictional profiles in an isolated in-memory PostgreSQL database and applies the same migrations and read policies. Local sign-in is available only on loopback in development, with short-lived sessions. Production uses Google login.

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

### T6–T12 delivery contract

- Programme-scoped Admin actions run in database transactions. Review stores the decision, the submitted revision, the approved catalogue value or justified override, and an audit event. Roster imports are atomic and report the failing row. Advisor and term operations check programme scope.
- Finalisation rechecks policy and approved scores under the same record lock used by submission and review. It preserves a numbered sequence of immutable snapshots. Reopening requires a reason and leaves previous issues searchable. Preview only renders a PDF. Publishing queues a unique issue for the current finalisation.
- A resumable batch prepares individual issues and reports each item. The private worker processes durable archive and mail tasks by stable key, with leases and safe retries. Local tests capture email instead of sending it.
- Advisor recaps are unique by advisor and term. Deputy approval is scoped by programme. A prepared report keeps its snapshot when approved. Aggregate views expose only approved metrics at programme/cohort level and suppress small groups. External sharing remains disabled until approved.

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
