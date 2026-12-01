# ENGAGE Web Application Design

## 1. Purpose and design basis

This document translates the [ENGAGE Web Application PRD](./ENGAGE-Web-Application-PRD.md) into a practical interface and application architecture. It uses the requested stack: HTML5, vanilla JavaScript, Tailwind CSS, and Google Sheets as the initial database.

The proposed runtime is a Google Apps Script web app using HTML Service. Apps Script keeps spreadsheet access on the server; the browser must never receive spreadsheet credentials or write directly to the database. Google Drive is the proposed private evidence/document store, and Gmail is the proposed email channel.

Google Sheets is a user-selected storage constraint, not a relational database. This design is suitable for a controlled pilot if access, locking, audit, backup, quotas, and workload limits are validated before launch. Reassess storage if volume or concurrent use exceeds pilot capacity.

## 2. Design principles

- **Simple first:** prioritize portfolio progress, review decisions, and next actions over decorative dashboards.
- **Policy-led:** show the cohort rule that produced every score and completion result.
- **Traceable:** preserve submission versions, decisions, finalization, and issued-document history.
- **Private by default:** all student and evidence data is restricted; authorization is enforced server-side.
- **Explicit scope:** admins select program, cohort, and period instead of relying on the active spreadsheet tab.
- **Responsive and accessible:** core submission and review tasks work on mobile and desktop, with keyboard navigation and readable status text.
- **Bahasa Indonesia first:** use approved FTR terminology and Indonesian date/academic-period formatting.

## 3. Application architecture

```text
Browser
  HTML5 views + Tailwind CSS + vanilla JavaScript
       | google.script.run (asynchronous, validated requests)
       v
Google Apps Script web app
  Identity and role checks
  Use-case services and business rules
  Google Sheets repository + LockService
  Private Drive evidence/PDF operations + Gmail notifications
       |
       +--> Private Google Sheets database
       +--> Private Google Drive folders
       +--> Gmail / approved institutional email
```

### 3.1 Front end

- Use semantic HTML5 forms, buttons, tables, dialogs, headings, and landmarks.
- Use vanilla JavaScript for page behavior and asynchronous service calls. Do not expose a Google API key, service-account credential, or privileged sheet ID to the browser.
- Use Tailwind CSS for layout, spacing, responsive breakpoints, color tokens, focus states, and reusable utility patterns. Compile the production CSS and include the generated stylesheet in the Apps Script HTML output; avoid relying on a development-only CDN at runtime.
- Keep server responses structured and small. Render returned values with safe DOM APIs; do not inject untrusted student text as raw HTML.
- Display loading, empty, success, validation, permission, and server-error states explicitly.

### 3.2 Server-side application

- Use Apps Script HTML Service to serve the application and `google.script.run` to call server functions asynchronously.
- Organize server functions around use cases: `getStudentDashboard`, `submitActivity`, `listReviewQueue`, `decideSubmission`, `finalizePortfolio`, `generateStudentLetter`, and `generateAdvisorReport`.
- Validate every request on the server: authenticated principal, role, allowed program/cohort scope, entity ownership, input shape, state transition, and policy rules.
- Never trust a client-supplied role, student ID, email, score, or authorization scope.
- Keep scoring, status transitions, serial allocation, and finalization on the server. The client may display computed values but is not their source of truth.
- Resolve the signed-in Google Workspace identity using an approved deployment model. Confirm that the chosen Apps Script execution identity reliably returns the active user's identity. If it cannot, do not launch with client-supplied email as a substitute; add a verified institutional sign-in flow first.

### 3.3 Google Sheets database

Use one private, institution-managed spreadsheet for the initial release, with one tab per entity. Treat the tabs as application tables, not as user-editable dashboards.

| Tab | Purpose |
|---|---|
| `Users` | Workspace identity, role, program/cohort scope, advisor assignment, active status |
| `Students` | Student ID, NPM stored as text, name, program, cohort, email, advisor, enrollment state |
| `Terms` | Academic year/semester, submission/revision dates, review/approval/report state |
| `Policies` | Versioned cohort thresholds, pillar minima, evidence rules, required activities, effective date |
| `Catalog` | Activity types, pillar, EAC value, eligibility and evidence rules, active policy version |
| `Activities` | Student activity submissions, dates, description, selected catalogue item, status, EAC snapshot, version |
| `Evidence` | Activity ID, private Drive file ID or approved reference, type, uploader, timestamp, review metadata |
| `ReviewEvents` | Append-only reviewer decisions, comments, timestamps, submission version, correction deadline |
| `Certificates` | Final snapshot, serial number, template/policy version, PDF file ID, recipient, delivery/issue state |
| `Reports` | Report scope/version, approval state, approver, publication/export/archive status |
| `SerialCounters` | Program/year counters used for certificate number allocation |
| `AuditLog` | Actor, action, entity ID, timestamp, reason, request/job ID, before/after references |
| `Jobs` | Batch/import/email/PDF/archive job state and per-record outcomes |

#### Data conventions

- Give every record a stable UUID. Store NPM as a string to preserve leading zeroes.
- Use explicit column headers and schema version; never infer fields from column positions.
- Store dates/timestamps in a consistent machine-readable form and format them for the Indonesian UI.
- Store an EAC value and policy/catalog version snapshot on each reviewed activity so later policy changes do not silently rewrite history.
- Keep `ReviewEvents` and `AuditLog` append-only. Current state may be cached on the activity row, but history must remain.
- Do not use editable spreadsheet formulas as the authoritative score or graduation decision.
- Store only Drive file IDs and metadata in Sheets. Do not store evidence bytes or public Drive links in a row.

### 3.4 Concurrency, recovery, and scale

- Use `LockService` around serial-number allocation and other shared write sequences. Re-read the counter while holding the lock, validate the target student/program/year, then write the counter and certificate record.
- Accept an idempotency key for retried jobs and submissions. A retry must return the existing outcome rather than allocate a new certificate or duplicate an email.
- Validate all batch rows before starting; process in bounded chunks; record per-row success/failure in `Jobs`; allow a safe retry of failed rows only.
- Validate spreadsheet size, Apps Script execution limits, quotas, and simultaneous reviewer load with realistic pilot data.
- Establish scheduled backups and a tested restore procedure. Restrict direct spreadsheet access to designated system owners and administrators.
- If atomic multi-tab updates, audit integrity, throughput, or recovery cannot be assured within Sheets, pause launch and obtain approval for a transactional database. Do not silently relax authorization or audit requirements to fit Sheets.

### 3.5 Evidence and generated documents

- Store uploaded evidence and generated PDFs in private Drive folders with controlled ownership and retention.
- The default is no public or "anyone with link" sharing. An authorized request must verify access before returning an evidence file.
- Keep the original file, uploader, activity, timestamp, file type, and review association.
- Generate PDFs from a versioned template using the finalized record snapshot. Previewing a document must not consume a serial number or send an email.
- Send emails only after an issuance/delivery action is committed; log recipient, timestamp, outcome, and retry state.

## 4. Information architecture

### Student

1. **Beranda** - overall EAC, cohort completion state, four-pillar progress, current deadline, pending/revision actions.
2. **Aktivitas Saya** - activity list with filters for pillar, term, and status.
3. **Ajukan Aktivitas** - category selection, activity details, evidence upload, and submission review.
4. **Detail Aktivitas** - evidence, status timeline, reviewer feedback, correction/resubmission action.
5. **Dokumen** - issued letters and download history.

### Admin Prodi

1. **Ringkasan** - cohort progress, pending review count, deadlines, report status, and job errors.
2. **Mahasiswa** - roster and profiles filtered by program/cohort; no positional spreadsheet operations.
3. **Review** - queue, evidence preview, policy criteria, decision, and correction note.
4. **Laporan Semester** - aggregate report, Deputy Dean approval, announcement export, and archive status.
5. **Finalisasi & Surat** - eligibility review, final snapshot, PDF preview, issue action, and batch result.
6. **Rekap Dosen Wali** - advisor assignment and period-specific summaries.
7. **Kebijakan** - restricted versioned cohort rules, catalog, deadlines, templates, and exceptions.
8. **Operasional** - authorized job failures, import results, and safe retries.

### Dosen Wali / Deputy Dean

- Dosen Wali sees only assigned advisees, their approved progress, and authorized reports.
- Deputy Dean sees reports awaiting approval and previously approved report versions; approval actions require a recorded decision and optional comment.

## 5. Key screen and interaction design

### Student dashboard

- Lead with a clear status label such as `Dalam Proses`, `Perlu Perbaikan`, `Memenuhi Syarat`, or `Sudah Final`.
- Show total EAC and a compact four-pillar breakdown. Distinguish approved points from pending claims.
- Show the specific cohort rule and unmet requirements; never show only a generic progress percentage.
- Provide one primary action: `Ajukan Aktivitas` when the window is open, otherwise explain the next available step.

### Activity submission

- Use a short, stepwise form: category/pillar; activity details; evidence; review and submit.
- Show catalogue EAC and evidence criteria before submission.
- Preserve drafts and validate required fields inline.
- On resubmission, show the admin's correction note and preserve the previous submitted version.

### Admin review

- Use a queue table with NPM, name, cohort, activity, pillar, submitted date, and status.
- Detail view pairs activity details and evidence with the applicable policy criteria.
- Require a reason/comment when returning or rejecting a claim.
- Offer distinct actions: `Validasi`, `Minta Perbaikan`, and (if approved by policy) `Tolak Final`.
- After decision, show the resulting EAC change and audit timestamp.

### Reports and finalization

- Show report scope, generation timestamp, approval state, and record count before publication/export.
- Mask names on the achievement announcement output; retain authorized names in restricted internal reports.
- Finalization requires a clear summary of the student's verified score and unmet/pending items, then explicit confirmation.
- PDF preview has no side effects. Issuance clearly displays the reserved serial number and recipient before commit.
- Batch operations show selected count, progress, per-student outcomes, and failed rows with retry controls.

## 6. Visual design

### Brand direction

Use a modern, restrained interface inspired by the colors described in UNPAR's official emblem: yellow, red/white, green, and black. The official source describes emblem elements, not an exact web UI hex palette; the hex values below are proposed interface tokens and must be checked against FTR's current brand guide before release.

Official reference: [UNPAR - Logo and Philosophy](https://unpar.ac.id/en/logo-and-philosophy/).

### Proposed color tokens

| Token | Hex | Use |
|---|---|---|
| `unpar-red` | `#9B1C31` | Primary actions, active navigation, key headings |
| `unpar-red-dark` | `#6F1425` | Hover/pressed primary actions, strong emphasis |
| `unpar-gold` | `#E5B83B` | Small accent, highlights, progress markers; not long body text |
| `unpar-green` | `#2D684B` | Verified/success states and secondary emphasis |
| `ink` | `#252525` | Main text and high-contrast icons |
| `muted` | `#667085` | Secondary labels and helper text |
| `canvas` | `#F7F6F2` | App background |
| `surface` | `#FFFFFF` | Cards, forms, tables, dialogs |
| `border` | `#E5E2DA` | Dividers, input outlines, table boundaries |
| `warning` | `#9A6700` | Needs attention / pending |
| `danger` | `#B4232D` | Error or final rejection |

### Tailwind and component guidance

- Define brand colors as named Tailwind theme tokens; use those tokens consistently rather than scattered arbitrary values.
- Use maroon for primary controls, gold sparingly, and green for verified outcomes. Keep large areas neutral and uncluttered.
- Status must include text and/or an icon; do not rely on color alone.
- Use a consistent 4/8px spacing rhythm, moderate corner radius, subtle borders, and restrained shadows.
- Typography: `Inter, ui-sans-serif, system-ui, sans-serif`; use clear hierarchy and comfortable line height.
- Primary and status text must meet WCAG AA contrast; validate actual token pairings before release.
- Reuse a small component set: `Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `FileUpload`, `Table`, `Dialog`, `Toast`, `EmptyState`, `LoadingState`, and `Pagination`.

### Responsive behavior

- Desktop: persistent side navigation, compact top bar with role/scope selector, content area with readable maximum width.
- Tablet: collapsible navigation and fewer visible table columns with detail drawers.
- Mobile: single-column cards and forms, explicit touch targets, horizontally scrollable tables only when necessary, and sticky submission actions.

## 7. Accessibility and content

- Use semantic HTML, labels, fieldset/legend where appropriate, keyboard-operable controls, visible focus, and logical heading order.
- Associate validation messages with fields and announce asynchronous results accessibly.
- Provide text equivalents for progress graphics and status badges.
- Use Bahasa Indonesia for interface labels; keep official English activity names only where the catalogue requires them.
- Use plain language for states and next steps, especially `Tolak` versus correction-required states.
- Support browser zoom and reflow without loss of core functionality.

## 8. Design risks and decisions

1. Google Sheets does not provide relational transactions or row-level authorization. All reads and writes must pass through the trusted server layer.
2. Apps Script user identity behavior depends on deployment and Workspace configuration. Confirm the login/deployment pattern with real student and staff accounts before building data access.
3. Drive evidence access must not rely on public links. Confirm a secure preview/download pattern and file-size limits.
4. Sheet quotas and batch concurrency may be insufficient at full faculty scale. Set a pilot cohort limit and define a migration trigger.
5. The proposed color hex values are not represented as official UNPAR brand codes. Obtain brand approval before visual sign-off.
6. The PRD's 2026 cohort formula references two required statuses not explained in the supplied materials. Do not hard-code them until policy owners identify them.
7. Finalization, report approval, and correction status need policy confirmation as listed in the PRD.

