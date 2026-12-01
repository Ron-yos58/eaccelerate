# ENGAGE Web Application Requirements

## 1. Purpose

This document defines implementation requirements for the ENGAGE web application. It complements the [ENGAGE Web Application PRD](./ENGAGE-Web-Application-PRD.md) and [design.md](./design.md).

The requested MVP stack is:

- **UI:** HTML5, vanilla JavaScript, Tailwind CSS.
- **Application/backend:** Google Apps Script web app using HTML Service; all privileged logic runs server-side.
- **Primary database:** a private Google Sheets spreadsheet with structured tabs.
- **Files:** private Google Drive folders for evidence and generated PDFs.
- **Email:** Gmail/approved institutional sender for notifications and issued documents.

Google Sheets is the requested database for the initial release. The product owner must approve pilot capacity and accept the operational limits before production use.

## 2. Roles and authorization requirements

| ID | Requirement |
|---|---|
| AUTH-01 | Every request must resolve an authenticated institutional user before reading or mutating student data. |
| AUTH-02 | The server must load the user's active role and scope from an authorized user directory; client-provided role/email/scope is never trusted. |
| AUTH-03 | Students may read/write only their own allowed portfolio and may not alter approved EAC, review state, or finalization state. |
| AUTH-04 | Admin Prodi may manage only explicitly assigned program/cohort records. |
| AUTH-05 | Dosen Wali may read only currently assigned advisees and authorized reports. |
| AUTH-06 | Deputy Dean may approve/return only reports routed to that role. Policy owners may edit policy only when explicitly authorized. |
| AUTH-07 | System administrators may troubleshoot the service but must not receive implicit authority to make academic decisions. Privileged access must be logged. |
| AUTH-08 | Evidence and PDFs must remain private. A file ID or URL is not authorization; every preview/download checks the current user's scope. |
| AUTH-09 | Denied access returns an explicit authorization error and writes no partial data. |
| AUTH-10 | Before production, verify Apps Script's deployed identity behavior with student, Admin, Dosen Wali, and Deputy Dean accounts. If user identity cannot be reliably established, add a verified institutional authentication flow before launch. |

## 3. Functional requirements

### 3.1 Student portfolio and submissions

| ID | Requirement |
|---|---|
| STU-01 | Show student identity, program, cohort, advisor, current policy version, active term, total approved EAC, per-pillar EAC, pending count, and completion result. |
| STU-02 | List activity submissions with category, pillar, date, EAC, status, last update, and reviewer feedback. |
| STU-03 | Allow a student to create/edit a draft activity with catalogue item, activity date, description, organizer/level/role fields required by the item, and evidence. |
| STU-04 | Validate required fields and evidence before submission; show a useful field-level message and do not silently discard entered data. |
| STU-05 | Enforce term submission and correction windows and the approved evidence-age rule. Display deadlines and the reason a submission is blocked. |
| STU-06 | On submission, assign a stable activity ID, record the submitter and timestamp, snapshot the applied catalogue/policy version, and place the record in the review queue. |
| STU-07 | Allow correction/resubmission only for an authorized state and open window. Preserve every submitted version and previous reviewer decision. |
| STU-08 | Exclude draft, pending, correction-requested, and rejected claims from verified EAC totals. |
| STU-09 | After finalization, prevent student edits and display the finalized status and available issued documents. |

### 3.2 Admin Prodi

| ID | Requirement |
|---|---|
| ADM-01 | Display roster with explicit program/cohort/term selectors; do not use active-sheet or selected-row state as the sole scope. |
| ADM-02 | Support roster search/filter by NPM, name, cohort, advisor, activity/review status, completion status, and finalization status. |
| ADM-03 | Show roster columns for student identity, program/cohort, advisor, approved total, per-pillar totals, pending count, last activity, completion state, and final state. |
| ADM-04 | Provide review queue filtering by program, cohort, term, pillar, submitted date, and status. |
| ADM-05 | Show the activity, supporting evidence, applicable criteria, and student history together in review detail. |
| ADM-06 | Allow `Valid`, correction request, and (if policy defines it) final rejection. Require a reason for correction/rejection. Record reviewer, timestamp, affected version, and decision. |
| ADM-07 | Recalculate approved totals and cohort eligibility on the server after each accepted decision; show which policy criteria are met or missing. |
| ADM-08 | Provide a finalization checklist that shows pending claims and unmet requirements before confirming final status. |
| ADM-09 | Provide individual and batch PDF preview/issue operations with explicit recipient and selected count. |
| ADM-10 | Provide job progress and per-record outcomes for batch operations; allow failed rows to be retried idempotently. |
| ADM-11 | Permit authorized creation of semester reports, review routing, publication/export, and archive tracking. |
| ADM-12 | Provide a period-specific Dosen Wali report and restrict output to the advisor's assigned students. |
| ADM-13 | Provide an authorized import preview, row validation report, and explicit commit step for legacy roster/score migration. |

### 3.3 Policy administration

| ID | Requirement |
|---|---|
| POL-01 | Store activity catalogue entries with stable IDs, official label, pillar, EAC value, evidence rules, eligibility notes, effective-from/to dates, and active/version state. |
| POL-02 | Store cohort thresholds and mandatory requirements as versioned data, not JavaScript constants or spreadsheet formulas. |
| POL-03 | A policy change must not silently alter a previously reviewed activity or issued certificate. Existing records retain their applied policy snapshot. |
| POL-04 | Require an authorized role and reason for catalogue, threshold, evidence-rule, or deadline changes. Append a policy audit event. |
| POL-05 | Support a Dean-authorized exception for uncatalogued activities, with rationale, EAC, approver, timestamp, and policy version. |
| POL-06 | Do not activate 2026+ requirements or the legacy `E17`/`E18` checks until the policy owner defines and approves them. |

### 3.4 Reports, approvals, and documents

| ID | Requirement |
|---|---|
| DOC-01 | Generate a semester aggregate report by program, cohort, term, and pillar from verified records. |
| DOC-02 | Route the report to the authorized Deputy Dean for approve/return with decision, comments, actor, and timestamp. |
| DOC-03 | Do not mark an unapproved report as publishable. The approved version must be immutable; corrections create a new version. |
| DOC-04 | Achievement announcement output contains NPM and approved points only, unless FTR approves a different privacy policy. |
| DOC-05 | Generate a student EAC letter from a finalized snapshot and include identity, program, issue date, serial number, approved total/per-pillar points, and verified activity detail required by the approved template. |
| DOC-06 | Previewing a PDF must not allocate a serial number, write an issued certificate, or send an email. |
| DOC-07 | Allocate certificate numbers uniquely under concurrent requests. Proposed legacy format is `FTR/ENGAGE/{program abbreviation}/{year}/{sequence}` with a three-digit sequence; exact scope/reset rules require approval. |
| DOC-08 | Record PDF file ID, template version, record snapshot, recipient, issue time, email result, and archive result. |
| DOC-09 | Generate an advisor summary for a selected academic period; include NPM/name, per-pillar and total EAC, completion and finalization status, limited to assigned advisees. |
| DOC-10 | Provide a validated export/archive operation for the approved FTR/DITMAWA destination, with item count and outcome log. |

## 4. Business rules

The authoritative scoring catalogue and source analysis are in Appendix A of the [PRD](./ENGAGE-Web-Application-PRD.md). Before launch, an authorized FTR owner must approve the version stored in Sheets.

1. Use the approved policy version for the student's cohort and activity date/term.
2. Do not count unverified or rejected activity toward approved totals.
3. The 2025 handbook requires 70 total EAC and minima of 10 Intellectual, 10 Leadership, 15 Social, and 15 Competitive for applicable cohorts.
4. The handbook sets legacy total-only transitions: 23 EAC for 2021/2022, 35 for 2023, and 52 for 2024.
5. The handbook sets SIAP = 5 and FYE = 15 for year one; the year-two-through-four minimum is 50 points distributed across the pillars.
6. Activities tied to coursework are ineligible. MBKM/MBKM Berdampak work already academically converted cannot be counted again, except competition achievements and article-related work.
7. Evidence must satisfy the approved issuer/type requirements and the handbook's one-year age limit, unless policy is formally amended.
8. Multiple relevant pillars may be credited only where the policy permits and the activity is not a course activity.
9. Unlisted activities require the authorized exception process.
10. The source formula applies the 2025 rule to 2026 and checks two undefined `Valid` cells (`E17`, `E18`). Do not treat this as approved policy until clarified.
11. Preserve the official pillar name after FTR resolves the handbook's `Kompetisi` versus spreadsheet `Prestasi` wording.
12. NPM is stored as text and is never assumed to be safe as a public identifier without the approved announcement policy.

## 5. Google Sheets data requirements

### 5.1 Storage structure

Use one private Google spreadsheet as the initial database. Suggested tabs and required columns:

| Tab | Required columns |
|---|---|
| `Users` | `UserId`, `Email`, `Role`, `ProgramIds`, `CohortScope`, `AdvisorStudentIds`, `Active`, `CreatedAt`, `UpdatedAt` |
| `Students` | `StudentId`, `NPM`, `Name`, `ProgramId`, `Cohort`, `Email`, `AdvisorId`, `EnrollmentStatus`, `CreatedAt`, `UpdatedAt`, `LegacyRef` |
| `Terms` | `TermId`, `AcademicYear`, `Semester`, `SubmissionOpenAt`, `SubmissionCloseAt`, `RevisionCloseAt`, `TermStatus` |
| `Policies` | `PolicyId`, `Version`, `CohortFrom`, `CohortTo`, `TotalMinimum`, `PillarMinimumsJson`, `RequiredActivitiesJson`, `EvidenceAgeDays`, `EffectiveAt`, `Status`, `ApprovedBy` |
| `Catalog` | `CatalogItemId`, `PolicyId`, `Label`, `Pillar`, `EAC`, `EvidenceRulesJson`, `EligibilityNotes`, `EffectiveFrom`, `EffectiveTo`, `Active` |
| `Activities` | `ActivityId`, `StudentId`, `TermId`, `CatalogItemId`, `ActivityDate`, `Title`, `Description`, `Organizer`, `Level`, `Role`, `Status`, `EACSnapshot`, `PolicyVersion`, `CurrentVersion`, `SubmittedAt`, `UpdatedAt` |
| `Evidence` | `EvidenceId`, `ActivityId`, `DriveFileId`, `FileName`, `MimeType`, `SizeBytes`, `UploaderId`, `UploadedAt`, `EvidenceType`, `AccessState` |
| `ReviewEvents` | `ReviewEventId`, `ActivityId`, `Version`, `ReviewerId`, `Decision`, `Reason`, `CreatedAt`, `CorrectionDueAt` |
| `Certificates` | `CertificateId`, `StudentId`, `SerialNumber`, `PolicyVersion`, `SnapshotJson`, `DriveFileId`, `TemplateVersion`, `IssuedAt`, `Recipient`, `EmailState`, `ArchiveState`, `IdempotencyKey` |
| `Reports` | `ReportId`, `TermId`, `ProgramId`, `Cohort`, `Version`, `DriveFileId`, `Status`, `ApproverId`, `DecisionAt`, `Comments`, `PublishedAt`, `ArchiveState` |
| `SerialCounters` | `CounterKey`, `ProgramId`, `Year`, `NextNumber`, `UpdatedAt` |
| `AuditLog` | `AuditId`, `ActorId`, `Action`, `EntityType`, `EntityId`, `Timestamp`, `Reason`, `RequestId`, `BeforeRef`, `AfterRef` |
| `Jobs` | `JobId`, `JobType`, `CreatedBy`, `CreatedAt`, `Status`, `TotalRows`, `CompletedRows`, `FailedRows`, `IdempotencyKey`, `ResultRef` |

### 5.2 Data integrity

- Every tab has a header row and a documented schema version.
- Every record uses a stable UUID primary identifier; foreign references use those IDs, not row numbers.
- NPM is text, unique for the approved student scope, and validated before import.
- Server functions check foreign IDs and current authorization before reading or writing.
- All EAC calculations are derived on the server from the activity and policy snapshot.
- `ReviewEvents` and `AuditLog` are append-only for application users.
- Do not allow direct end-user edits to the database spreadsheet.
- Batch writes must detect duplicate IDs and stale versions before update.
- Backups and restore tests must be documented before production cutover.

## 6. Application service requirements

All service methods are server-side Apps Script functions exposed through the HTML Service bridge. Each method returns a consistent response shape:

```js
{ ok: true, data: /* result */, requestId: "..." }
{ ok: false, error: { code: "...", message: "..." }, requestId: "..." }
```

Do not return stack traces, spreadsheet IDs, Drive credentials, or other users' data to the client.

| Service | Purpose |
|---|---|
| `getSession` | Resolve authenticated user, role, and allowed scope |
| `getStudentDashboard` | Return the current student's totals, requirements, pending items, and deadlines |
| `listActivities` | Return authorized activities with paging and filters |
| `saveDraft` | Validate and save an owned draft |
| `submitActivity` | Validate window/evidence/policy, snapshot the policy, and enqueue review |
| `listReviewQueue` | Return review items within the caller's authorized program/cohort |
| `decideSubmission` | Write decision and append review/audit events under a lock |
| `getRosterSummary` | Return scoped admin status and cohort progress |
| `finalizePortfolio` | Validate eligibility, snapshot verified records, and lock student editing |
| `previewCertificate` | Generate a non-issued preview without serial allocation or email |
| `issueCertificate` | Idempotently allocate number, generate PDF, record and email |
| `generateAdvisorReport` | Create selected-period report for authorized assigned advisees |
| `approveReport` | Approve or return the report and append audit event |
| `importRoster` | Validate rows and produce an import preview; commit only after explicit confirmation |
| `getJobStatus` / `retryJob` | Return authorized batch status and retry failed idempotent rows |

Page data is loaded after `getSession`; each service still performs its own authorization check. A hidden menu item is not an authorization control.

## 7. Interface requirements

- All pages use HTML5 semantic elements and vanilla JavaScript.
- Tailwind CSS is the only UI styling utility framework; define brand tokens in one Tailwind configuration/source file and avoid scattered arbitrary hex colors.
- The color direction is UNPAR-inspired: proposed maroon, gold, green, white, and charcoal. See [design.md](./design.md) for proposed values and the official emblem reference. Proposed hex values must not be presented as official brand standards.
- The interface is Bahasa Indonesia first, responsive, keyboard accessible, and uses text/icon as well as color for statuses.
- Student screens include dashboard, activity list, submission, review feedback, and documents.
- Admin screens include summary, roster, review queue, reporting/approval, finalization/certificates, policy management, and job operations.
- Dosen Wali and Deputy Dean pages are read-only except for their authorized report-approval actions.
- Tables support loading, empty, error, pagination, and filtered states.
- Forms retain safe draft data after validation errors and warn before discarding unsaved changes.

## 8. Security, privacy, and operations

| ID | Requirement |
|---|---|
| SEC-01 | The database spreadsheet is private and accessible only to the backend owner and designated custodians. |
| SEC-02 | No privileged spreadsheet/Drive token or API key is embedded in HTML, JavaScript, URL parameters, or browser storage. |
| SEC-03 | Every read/write validates the authenticated principal, requested record, current role, and scope server-side. |
| SEC-04 | Store evidence in private Drive folders; never make files public to enable preview. |
| SEC-05 | Escape user-generated content when rendering; validate file type and configured size limit server-side. |
| SEC-06 | Append audit records for login/scope changes, submissions, decisions, policy changes, finalization, certificate issuance, report approval, export, and retries. |
| SEC-07 | Use `LockService` and idempotency keys for serial counters and batch operations; do not report success until the corresponding write is confirmed. |
| SEC-08 | Provide explicit failure messages and job records; do not silently swallow exceptions or leave partial success unreported. |
| SEC-09 | Define retention, evidence deletion, student withdrawal, backup, recovery, and incident-response policies with FTR before launch. |
| SEC-10 | Limit spreadsheet and Apps Script access to named custodians; review access periodically and remove it when roles change. |
| OPS-01 | Pilot with representative concurrency and batch size, including at least the legacy guide's 50-student timeout scenario. |
| OPS-02 | Monitor Apps Script execution errors, Sheets/Drive/Gmail quotas, failed jobs, duplicate-prevention events, and storage usage. |
| OPS-03 | Establish approved thresholds that trigger a move from Google Sheets to a transactional database before reliability or privacy degrades. |

## 9. Acceptance criteria

1. An unauthenticated request cannot read student, policy, evidence, roster, or report data.
2. A student cannot read another student's activity/evidence by changing an ID or URL.
3. An Admin cannot operate outside their assigned program/cohort; an advisor cannot view an unassigned student.
4. Submission and score results are identical across UI refreshes because the server is authoritative.
5. An activity changes total EAC only after an authorized `Valid` decision and uses the policy version recorded at review.
6. Correction requests preserve the original submission and decision history.
7. Finalization blocks student changes and captures a stable snapshot; authorized reopen is audited.
8. Previewing a certificate consumes no number and sends no email.
9. Concurrent issuance requests produce unique serials; retrying the same idempotency key does not issue a duplicate.
10. Batch jobs show every row's result; retrying failed rows does not duplicate successful side effects.
11. Evidence access is denied to a user without record scope even if they know the Drive file ID.
12. Report approval is required before publication; the announcement export omits names.
13. A roster import preview flags malformed, duplicate, or incomplete rows and makes no changes until confirmed.
14. The app works at approved mobile/desktop breakpoints and passes the agreed keyboard and contrast checks.

## 10. Decisions required before build

- Confirm Apps Script deployment mode and a reliable institutional identity/authorization mechanism.
- Approve the 2026+ cohort rules and identify the legacy `E17` / `E18` requirements.
- Confirm `Kompetisi` versus `Prestasi` official naming and `Tolak` correction/final-rejection behavior.
- Confirm the semester calendar, finalization permissions, certificate template/signature/numbering, and report approval chain.
- Confirm Google Sheet pilot size/concurrency limits, Drive evidence permissions/retention, and backup/restore ownership.
- Confirm email sender, portal announcement integration, and DITMAWA archive destination.
- Approve the proposed UNPAR-inspired colors with the current FTR/UNPAR brand guide.
- Set a migration cutoff and determine which existing student records and evidence will be imported.

