# ENGAGE Web Application Design

## 1. Purpose and status

This design translates the [ENGAGE Web Application PRD](./ENGAGE-Web-Application-PRD.md) and [implementation requirements](./requirements.md) into a proposed MVP for FTR UNPAR. The primary interface language is Bahasa Indonesia. It is a design proposal, not a description of a deployed website.

The repository currently contains three Admin Prodi Apps Script variants and supporting documents, not the proposed web application. The scripts operate on active spreadsheets, create and synchronize student sheets, generate and email PDFs, and protect ranges during finalization. Report approval, publication, and archiving are described in the PRD as handbook workflows, not existing script features. The TE variant also includes formula-maintenance functions.

The requested initial stack is HTML5, vanilla JavaScript, and Tailwind CSS served by Google Apps Script HTML Service, with private Google Sheets as the application store, Google Drive for files, and an approved institutional email sender. Sheets is a pilot constraint, not a transactional database. Identity, access control, reliability, and capacity must be demonstrated before production.

## 2. Design objectives

- Give students a persistent portfolio with understandable progress, deadlines, feedback, and next actions.
- Give reviewers explicit program, cohort, and term scope rather than relying on an active sheet or row.
- Calculate verified EAC from an approved, versioned catalogue and cohort policy; preserve historical decisions.
- Keep evidence, student records, and internal reports private and enforce permissions on the server.
- Make finalization, report approval, document issuance, imports, and retries observable and auditable.
- Provide accessible, responsive workflows without reproducing spreadsheet-specific mechanics.

## 3. Users and access

| Role | Main capabilities | Scope |
|---|---|---|
| Mahasiswa | Maintain own drafts, submit evidence, respond to feedback, see progress and issued documents | Own portfolio; edits subject to window and finalization |
| Admin Prodi | Manage roster, review submissions, finalize portfolios, issue documents, and prepare reports | Assigned programs and cohorts |
| Dosen Wali | View approved progress and authorized reports | Assigned advisees only |
| Deputy Dean / approver | Approve or return semester reports | Reports routed to the role |
| Policy owner | Manage catalogue, policies, deadlines, templates, and authorized exceptions | Explicitly assigned configuration |
| System administrator | Diagnose technical problems and job failures | Authorized operational access, not automatic academic decision authority |

Every read, download, and mutation resolves an authenticated institutional principal and checks the current role, scope, ownership, and applicable workflow state on the server. File IDs, URL parameters, and client-supplied roles or scores are not authorization. Confirm the identity provider, role provisioning, and Apps Script execution model with real student and staff accounts. If user identity cannot be verified reliably, do not launch or accept a client-supplied email as a substitute.

## 4. Proposed architecture

```text
Browser: HTML5 + compiled Tailwind CSS + vanilla JavaScript
    | google.script.run: validated asynchronous requests
    v
Apps Script: authenticated principal + authorization
    | use cases, policy evaluation, workflow and audit
    +-- Private Sheets: records, policy versions, job state
    +-- Private Drive: evidence and generated documents
    +-- Approved email: notifications and document delivery
```

- Serve semantic HTML via HTML Service and compile Tailwind CSS for deployment. Render untrusted content with safe DOM APIs, not raw HTML.
- Keep access checks, evidence validation, EAC calculation, review transitions, finalization, and document numbering server-side. The client displays results, not authoritative scores.
- Use use-case boundaries for portfolio, submissions, reviews, policy, reports, documents, and operations. Validate inputs and return explicit validation, authorization, conflict, and operational errors.
- Keep spreadsheet and Drive access private. Evidence preview/download must check current authorization; do not use public links by default. Accept external evidence links only if FTR approves them.
- Treat direct sheet editing as an exceptional, controlled administrative operation. Configure backups and test restore procedures before pilot use.

### Sheets and operational limits

Use stable IDs and named headers, store NPM as text, and keep timestamps consistently in machine-readable form. Use locks and re-read state before shared writes such as number allocation. A lock does not make writes across tabs, Drive, and email atomic. Record each step and its outcome; reconcile incomplete operations before retrying. Do not promise exactly-once email delivery when a send's outcome is unknown: flag it for reconciliation rather than silently sending again.

Validate concurrent review, serial allocation, audit integrity, Apps Script execution limits, quotas, backup/restore, and realistic batch sizes during the pilot. If required atomicity, authorization, or recovery cannot be assured, pause launch and obtain approval for a transactional store instead of weakening these requirements.

## 5. Data and policy

The following are proposed logical entities; spreadsheet tab layout and column schemas must be versioned before implementation.

| Entity | Essential data and invariant |
|---|---|
| Users and assignments | Verified identity, active role, program/cohort scope, advisor assignments |
| Students | Stable ID, NPM, name, program, cohort, institutional email, advisor, enrollment state, legacy reference |
| Terms | Academic period and configured submission, correction, and review dates |
| Policies and catalogue | Effective versions, activity values, pillar requirements, evidence rules, required activities, and authorized changes |
| Submissions and evidence | Student, catalogue selection, activity details, submitted versions, private file references, timestamps, policy snapshot |
| Review events | Submission version, reviewer, decision, reason, timestamp, and correction deadline; append-only history |
| Finalizations and certificates | Final verified snapshot, actor, policy/template version, serial, PDF, recipient, issuance and delivery states |
| Reports and approvals | Scope, period, report version, decision, approver, publication and archive outcomes |
| Audit events and jobs | Actor/action/entity history, request or job ID, per-record progress, errors, and retry/reconciliation state |

Store Drive file IDs and metadata, not evidence bytes, in Sheets. Version decisions and policy snapshots so later changes do not silently rewrite approved activity or issued documents. Audit privileged actions and changes to policies, reviews, finalizations, reports, and outputs.

Only verified activities contribute to approved totals. Drafts, pending claims, correction requests, and rejections do not. Evaluate completion against the approved policy for the student's cohort, and show unmet conditions rather than relying on a percentage alone.

The PRD records thresholds of 23 EAC for 2021/2022, 35 for 2023, and 52 for 2024. The 2025 sources specify 70 EAC and pillar minima of 10 Intellectual, 10 Leadership, 15 Social, and 15 Competitive. The 2026 rule and the legacy `E17`/`E18` checks require policy-owner confirmation; do not activate them as assumed rules. Confirm the student-facing fourth-pillar label and the handling of MBKM exceptions before implementation.

## 6. Information architecture

| Role | Navigation | Primary task |
|---|---|---|
| Mahasiswa | Beranda, Aktivitas Saya, Ajukan Aktivitas, Dokumen | Understand progress and submit or correct evidence |
| Admin Prodi | Ringkasan, Mahasiswa, Review, Laporan Semester, Finalisasi & Surat, Rekap Dosen Wali | Review work and manage scoped outcomes |
| Dosen Wali | Mahasiswa Bimbingan, Laporan | Review assigned advisees' approved progress |
| Deputy Dean | Laporan untuk Persetujuan, Riwayat | Approve or return the correct report version |
| Policy/operations staff | Kebijakan, Operasional | Maintain authorized configuration and resolve failures |

Show only destinations authorized for the current role. Program, cohort, and period selectors must remain visible for scoped admin operations; display selected scope and affected record count before bulk actions.

## 7. Main workflows

### Student portfolio and submission

1. Beranda shows approved total and pillar breakdown, applicable cohort policy, missing requirements, pending/correction counts, and the active deadline. Distinguish pending claims from approved points.
2. The student selects a catalogue activity, enters required details, attaches evidence, and reviews the claim. Show evidence criteria and validate the submission and correction windows and approved evidence-age rule.
3. Preserve drafts and show field-level errors without losing entered data. A successful submission displays its timestamp and status.
4. A correction request displays the reviewer note and deadline. Resubmission creates a new version while retaining previous submissions and decisions.
5. After finalization, ordinary student edits are blocked; explain the final state and show available issued documents.

### Review and finalization

1. Admin filters the queue by authorized program, cohort, period, pillar, and status; the detail view places activity, evidence, criteria, history, and decision controls together.
2. `Valid` accepts an eligible version. A correction request requires a reason. Final rejection is available only if policy defines it. Record reviewer, timestamp, decision, reason, and affected version; notify the student through approved channels.
3. Recalculate verified totals server-side. On conflicting or stale decisions, return a conflict and require the reviewer to reload rather than overwrite another decision.
4. Before finalization, show verified totals, applicable policy, unmet requirements, and unresolved claims. An authorized confirmation records an immutable snapshot. Reopening requires authorization, a reason, and an audit event.

### Reports, issuance, and migration

- Generate a semester report for an explicit program, cohort, and period. The approver approves or returns a specific version with a recorded decision. Publication requires approval of that version; corrections produce a new version.
- The achievement announcement contains NPM and verified points only as specified by the PRD. NPM can still identify a student; confirm the destination and audience rather than treating this output as anonymous.
- Preview a student letter without allocating a serial, issuing a document, or sending email. Issuance uses a finalized snapshot and records serial, template version, recipient, PDF, delivery, and archive outcomes. Confirm numbering scope, signer, and reissue rules.
- Dosen Wali reports use a selected period and contain only the authorized advisor's assigned students. Archive/export destinations and ownership need confirmation.
- Import legacy rosters and records through validation and preview before explicit commit. Report duplicate or invalid NPMs, missing fields, and rejected rows; retain source references and agree evidence-migration scope before cutover.
- Batch operations show progress and individual outcomes. Retry only failed steps with an idempotency key and reconciliation of uncertain external effects; never silently duplicate a serial, document, or email.

## 8. Interface and visual direction

The existing repository has no implemented web UI or verified brand-token source. The following is a proposed direction, not an extracted or official design system. Confirm it against the current FTR brand guide before release.

| Proposed token | Value | Intended use |
|---|---|---|
| Primary red | `#9B1C31` | Primary actions and active navigation |
| Dark red | `#6F1425` | Primary hover and pressed states |
| Gold | `#E5B83B` | Restrained accents, not long body text |
| Green | `#2D684B` | Verified and success states |
| Ink | `#252525` | Primary text |
| Muted | `#667085` | Secondary labels, subject to contrast validation |
| Canvas / surface | `#F7F6F2` / `#FFFFFF` | Background and content surfaces |
| Border | `#E5E2DA` | Dividers and control boundaries |
| Warning / danger | `#9A6700` / `#B4232D` | Attention and errors |

Use a restrained operational interface: readable tables and forms, clear headings, a consistent 4/8px spacing rhythm, moderate radii, and minimal shadows. Proposed typography is `Inter, ui-sans-serif, system-ui, sans-serif`; use a local/system fallback if the font is unavailable. Reuse buttons, fields, status badges, tables, dialogs, feedback messages, and empty/loading states.

Desktop may use persistent side navigation; on smaller screens use collapsible navigation, single-column forms, and card or scrollable-table layouts as appropriate. Never rely on color alone for status. Use semantic labels, visible keyboard focus, accessible dialog behavior and asynchronous feedback, and support zoom/reflow. Validate actual text and control contrast to WCAG AA before release.

## 9. Release gates and unresolved decisions

1. Confirm institutional identity, role provisioning, Apps Script deployment identity, and scoped access using real roles.
2. Approve cohort rules, `E17`/`E18`, pillar labels, correction versus rejection terminology, deadlines, and reopening authority.
3. Confirm evidence upload types, size limits, retention, private access, and migration scope.
4. Agree ownership and destinations for Deputy Dean approval, announcement, DITMAWA archive, email, and document templates.
5. Establish pilot volume, capacity, service targets, backups, restore procedures, and a migration trigger for storage limits.
6. Verify concurrent issuance, audit integrity, recovery after partial failure, and safe retries before production.
7. Test student, admin, advisor, and approver journeys across access boundaries, keyboard use, responsive layouts, and approved policy examples from the PRD.
