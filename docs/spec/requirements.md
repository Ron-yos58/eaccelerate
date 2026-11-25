# EACcelerate — Requirements

## 1. Purpose

EACcelerate is the single web system for managing ENGAGE Activity Credit (EAC) across Teknik Industri, Teknik Kimia, and Teknik Mekatronika at FTR UNPAR. It replaces student-owned EAC workbooks with a role-based website and central data store.

## Policy authority

`Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf`, including the attached SK Dekan, is the sole authority for EAC policy. This requirements document translates the guide into product behavior; it does not define, override, or infer policy. When this document and the guide differ, the guide prevails. Any guide rule that cannot be represented unambiguously is recorded as `pending_policy` until an authorised policy decision is available.

## 2. Actors and access

| Actor | Permitted scope |
| --- | --- |
| Student | Their own EAC record, submissions, progress, and official documents. |
| Programme Admin | Assigned programmes, cohorts, students, submissions, finalisation, documents, and operations. |
| Academic Advisor (Dosen Wali) | Assigned advisees only. |
| Deputy Dean | Semester reports within their approved scope. |
| Faculty/programme manager | Approved aggregate analytics only. |
| Non-operational stakeholder | Aggregate, non-identifying analytics only when explicitly published. |

Unauthenticated users have no access. Every protected operation must be authorised on the server, not merely hidden in the interface.

## 3. Functional requirements

### FR-01 — Identity and scope

- Admin can manage programmes, cohorts, active terms, students, and Academic Advisor assignments.
- A student has one EAC record for their programme/cohort context.
- Bulk actions always show their selected programme, cohort, and term.
- Duplicate student identity, invalid data, and out-of-scope data are rejected with an actionable reason.

### FR-02 — Student submission

- Student can create a draft activity with date, title, description, role, level, duration/result where applicable, pillar, and declared catalogue activity.
- Student can upload or attach evidence and submit only when required information exists.
- Student can flag an activity as outside catalogue, course-related, MBKM-related, or multi-pillar for manual policy review.
- Student can revise only a submission returned for revision; the previous review history remains visible to Admin.

### FR-03 — Catalogue and policy

- Admin can manage versioned catalogue entries with pillar, score, evidence requirements, eligibility conditions, and effective period.
- The approved score and catalogue snapshot are preserved on the reviewed submission.
- Non-catalogue activities do not receive points automatically.
- A policy version defines requirements per cohort: total EAC target, pillar targets where applicable, effective dates, and whether the rule set is complete.
- An incomplete or missing policy version must produce `pending_policy`, never an automatic eligible outcome.

### FR-04 — Review

- Admin can see submitted, revision-required, policy-review, and failed-operation queues.
- Admin can approve, reject, or request revision with mandatory rationale where the decision changes student action.
- Admin can change approved pillar/score only with recorded rationale.
- Only approved submissions count toward progress and eligibility.

### FR-05 — Progress and eligibility

- Student and Admin see approved total, totals per pillar, shortfalls, and eligibility status.
- Cohorts 2021–2024 use the confirmed total thresholds in the PRD: 23, 23, 35, and 52 EAC respectively.
- Cohort 2025 requires 70 EAC plus intellectual 10, leadership 10, social 15, and competitive 15, subject to the unresolved SIAP/FYE policy confirmation.
- Later cohorts and unresolved rules remain `pending_policy` until a policy owner completes them.

### FR-06 — Finalisation and corrections

- Admin can finalise only an eligible, policy-complete record with approved evidence.
- Finalisation locks the record and included submissions against ordinary change.
- Reopening requires authorised role and recorded reason; it preserves an audit trail and does not erase issued document history.

### FR-07 — Documents, archives, and notifications

- Admin can preview a student document without sending email.
- Publishing allocates a unique, non-reusable document number and produces a PDF from a finalised snapshot.
- Published documents are archived and searchable by student, programme, cohort, term, and document number.
- Student receives email when a review decision or official PDF becomes available.
- Admin receives actionable email for new/pending submissions and operational failures.
- An Academic Advisor receives one term recap containing only assigned advisees.
- Retried work must not issue duplicate documents or email notifications.

### FR-08 — Dashboards and reports

- Admin dashboard shows operational queues, cohort progress, finalisation readiness, and batch outcomes.
- Student dashboard shows only their own progress and next actions.
- Advisor dashboard/recap shows assigned advisees only.
- Manager dashboard uses approved aggregates by programme and cohort.
- External/stakeholder analytics must not expose identity or enable identity-revealing drill-down.
- Admin can prepare term reports for Deputy Dean verification and approval.

### FR-09 — Reliability and audit

- Batch processes report each item as succeeded, failed, or skipped with a reason.
- Retrying a batch resumes unfinished work only.
- The system records actor, timestamp, scope, result, and rationale for review decisions, access-sensitive actions, finalisation, document publication, and batch actions.

## 4. Non-functional requirements

- **Privacy:** student data is visible only to permitted roles and assignments.
- **Security:** authentication secrets, document storage credentials, and email credentials stay server-side.
- **Integrity:** document numbering, finalisation, and progress calculation are transactional.
- **Accessibility:** core tasks are usable with keyboard navigation, readable labels, validation feedback, and responsive layouts.
- **Observability:** failed external integrations and batch items are visible to Admin with safe diagnostic context.
- **Testability:** domain rules and Google Workspace adapters are separable; the end-to-end student-to-document journey is automated in a non-production environment.

## 5. Acceptance seam

A test administrator prepares a test student. That student signs in, submits evidence, receives an Admin decision, and sees recalculated progress. An Admin finalises an eligible record, previews then publishes one PDF, and the system archives it and queues the correct notification. The same term produces an Academic Advisor recap without exposing another advisor's students. A retry after a simulated failure creates neither duplicate PDF nor duplicate email.

## 6. Out of scope

- Changing EAC policy, score rubric, or thresholds without policy-owner approval.
- Automatic approval of evidence.
- Historical data migration, a student spreadsheet workflow, mobile-native apps, LMS/ERP replacement, and production use of real student data during testing.
