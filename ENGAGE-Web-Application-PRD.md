# ENGAGE EAC Web Application

## Product Requirements Document

| Field | Value |
|---|---|
| Status | Draft for stakeholder review |
| Product | Web application replacing the current ENGAGE Google Sheets and Apps Script workflow |
| Organization | Fakultas Teknologi Rekayasa (FTR), Universitas Katolik Parahyangan |
| Primary language | Bahasa Indonesia |
| Source basis | ENGAGE handbook, Admin Prodi dashboard guide, and three Admin Prodi Apps Script variants |

This PRD captures requirements evidenced by the supplied materials and proposes a web product that supports them. Where the sources conflict or do not define a rule, the item is called out for confirmation rather than silently treated as settled policy.

## 1. Product summary

ENGAGE records, reviews, scores, and recognizes students' extracurricular development through ENGAGE Activity Credit (EAC). It is a required graduation/yudisium program for FTR students. The current process combines a master spreadsheet per program, individual student Google Sheets, shared Drive folders, manual evidence review, Apps Script synchronization, and emailed PDF reports.

The new web application will provide a single, role-based system of record for student activities and evidence, cohort-specific EAC progress, administrative review and finalization, and official reporting. It should replace the need to create and maintain a separate Google Sheet for each student while preserving the approved ENGAGE policy, evidence history, and official document outputs.

### Problem statement

- Student activity data is distributed across individual spreadsheets and Drive folders.
- Admins manually review evidence, mark status, synchronize scores to a roster, and resolve access issues.
- Spreadsheet column positions, formulas, and selected tabs are operationally significant and easy to break.
- Bulk scripts can time out on larger cohorts and require manual retries.
- Semester review, revision, approval, announcement, and archiving involve steps that are only partly automated.
- The guide, handbook, and scripts do not fully agree on current menu labels, finalization behavior, or cohort rules.

### Product vision

Give each student one reliable ENGAGE portfolio; give authorized staff a traceable review and reporting workflow; and make EAC policy, deadlines, and outputs manageable without spreadsheet-specific operations.

### Current-state implementation notes

- The three Apps Script files implement parallel Admin Prodi workflows: create student sheets and email links, synchronize EAC/pending/final status, review/finalize records, generate and email student PDFs, and generate Dosen Wali summaries.
- All commands operate on the active spreadsheet/tab, and the scripts rely on fixed row/column positions. The web application should replace this implicit scope with explicit program, cohort, and reporting-period selection.
- `code_adm_te.gs` includes a bulk dashboard-formula/conditional-format repair action not present in the TI/TK variants; treat formula repair as a policy/configuration migration concern, not a routine user workflow.
- The Admin guide numbers the Dosen Wali report as menu item 8, while the supplied scripts expose it as item 7. The TE script adds a separate item 9 for formula maintenance.
- The handbook SOP includes Deputy Dean approval, anonymized achievement publication, and DITMAWA archiving; those steps are not implemented by the supplied Apps Script functions.
- The Admin guide says finalization changes student access from Editor to Viewer. The supplied lock function applies sheet/range protections; it does not change the underlying file-sharing role. Confirm the intended outcome before reproducing it.

## 2. Goals and success measures

### Goals

1. Maintain a complete, auditable record of student ENGAGE submissions, evidence, decisions, and EAC totals.
2. Make cohort-specific completion requirements clear to students and reviewers.
3. Reduce manual roster synchronization, spreadsheet sharing, formula maintenance, and repetitive document preparation.
4. Support the documented semester submission and review cycle, including corrections and approval.
5. Produce consistent, verifiable student letters and Dosen Wali summaries.
6. Preserve privacy through access scoped to the user's role, program, and assigned advisees.

### Success measures

Targets should be set by FTR before pilot launch. The system should report:

- Percentage of active students with a complete portfolio and submission by the configured deadline.
- Median time from submission to first admin decision and from correction to re-review.
- Number of submissions pending review, awaiting student correction, and overdue.
- Percentage of student records with complete accessible evidence.
- Percentage of report and certificate jobs completed without manual rework.
- Number of duplicate, failed, or retried emails, PDFs, and serial numbers.
- Admin time spent preparing semester reports and Dosen Wali summaries.
- Number of access-control or data-correction incidents.

## 3. Users and access

| User | Core needs | Proposed access |
|---|---|---|
| Student | Submit and track activities, evidence, feedback, and EAC progress | View and edit own portfolio while submissions are open; view decisions and issued documents |
| Admin Prodi | Manage program roster, deadlines, evidence review, corrections, finalization, and reports | Manage only assigned program(s) and cohorts; review and decide submissions; perform authorized batch actions |
| Dosen Wali | Monitor assigned students' progress | Read-only access to assigned advisees and their approved summaries; no access to unrelated students |
| Deputy Dean / faculty approver | Verify and approve aggregate reports | Review report packages and record approval, return, or comments |
| Policy administrator / authorized FTR owner | Maintain cohort rules, activity catalogue, deadlines, templates, and exceptions | Manage policy and configuration with audit history; access limited to authorized staff |
| System administrator | Operate application and resolve technical issues | Technical administration; business decisions remain with authorized ENGAGE staff |

Institutional identity and exact role assignments are not specified by the source files. The recommended approach is institutional sign-in plus explicit program/cohort/advisee authorization. Confirm the identity provider and role-provisioning owner before implementation.

## 4. Scope

### MVP scope

- Student and staff authentication and role-based authorization.
- Student roster and profile management by study program and cohort.
- A persistent student ENGAGE portfolio with activity catalogue, evidence, status, comments, and EAC totals.
- Configurable academic calendar, submission windows, and correction windows.
- Admin review queue with evidence viewing, approval/rejection or correction request, and decision history.
- Cohort-aware progress dashboard and completion calculation.
- Finalization/locking of approved records.
- Semester reports, approval workflow, approved-points announcement export, and archive.
- Official student EAC letter PDF, sequential number allocation, email delivery, and document archive.
- Dosen Wali PDF or web summary for assigned advisees.
- Notifications, action history, failure visibility, and safe retry for batch jobs.
- Initial roster and legacy-record migration/cutover process.

### Out of scope unless separately approved

- Changing ENGAGE policy, EAC values, or graduation eligibility rules without an authorized policy decision.
- Replacing institutional student-information, academic, or yudisium systems.
- Automatic approval of evidence using AI.
- Public access to student portfolios or evidence.
- Automatic EAC credit for academic coursework.
- Recreating spreadsheet formulas, menu mechanics, folder structures, or manual Drive permission repair as product features.

## 5. Business workflows

### 5.1 Program and cohort setup

1. Authorized staff configure the program, cohort, active roster, student identifiers, student email, Dosen Wali assignment, policy version, and semester dates.
2. Staff configure submission and correction windows and any cohort-specific requirements.
3. The application validates roster records and reports missing or duplicate student identifiers before opening submissions.
4. Students receive access to their own ENGAGE portfolio. The existing workbook pattern creates one student file for continued use during active study; the web equivalent is one persistent portfolio per student.

### 5.2 Student activity submission

1. Student selects an activity category/pillar, supplies activity date and description, and provides the required certificate and supporting evidence.
2. System checks required fields, file/link availability, submission window, duplicate claims, and applicable evidence-age rules.
3. Student submits the activity for review and receives a timestamp and submission status.
4. Student can see total EAC, EAC by pillar, pending items, progress toward cohort requirements, and feedback.
5. After a reviewer's correction request, the student updates the record and resubmits during the configured correction window. Previous submissions and decisions remain auditable.

The handbook says evidence is submitted each semester after UAS, with activity evidence no more than one year old. Its SOP places initial submissions in the first week after UAS, review in weeks one and two, a one-week student revision period around week three, and a further revision check in week four after UAS Genap. These dates must be configurable and confirmed against the current academic calendar.

### 5.3 Admin review and verification

1. Admin filters the review queue by program, cohort, semester, pillar, and status.
2. Admin views activity details and evidence without needing to open a student-owned spreadsheet.
3. Admin records a decision: verified (`Valid`), correction required / rejected (`Tolak`, with a reason), or another approved status.
4. Only verified activities contribute to approved EAC totals and official outputs.
5. Student receives the decision and reviewer feedback. Admin can re-review a corrected submission.
6. Admin can see reviewer, decision timestamp, old/new values, and reason for every decision.

The Admin Prodi guide describes marking evidence `Valid` or `Tolak` and adding a note when correction is needed. The web workflow should distinguish a correctable submission from a final rejection, while retaining the institution's preferred labels.

### 5.4 Semester report, approval, publication, and archive

1. Admin generates an aggregate report of verified student achievement by program, cohort, and pillar.
2. Deputy Dean reviews the report and records approval or returns it with comments.
3. After approval, Admin publishes the achievement announcement using NPM and verified points only; the handbook says not to publish student names in this announcement.
4. Admin exports or archives validated student records in the designated FTR/DITMAWA repository.
5. The system records report version, approver, approval date, publication date, and archive/export status.

These are documented in the handbook SOP but are not implemented by the supplied Apps Script functions. Confirm whether the new website owns these steps or integrates with an existing student portal and DITMAWA process.

### 5.5 Completion, finalization, and student letter

1. Admin reviews the student's cohort requirement summary and resolves pending submissions.
2. Authorized Admin marks the portfolio final. The system captures a final snapshot and prevents further student edits; reopening requires an authorized reason and audit record.
3. Admin previews the official EAC letter before issuance.
4. On issuance, system allocates a unique sequential letter number, generates a PDF with student identity, program, date, EAC by pillar and total, and verified activity details, then emails it to the student.
5. The final PDF and delivery status are retained in the student's record and administrative archive.
6. Admin can issue one letter or run a batch for eligible finalized students. Batch failures must be visible and safely retryable without duplicate letters or number allocation.

The legacy number format is `FTR/ENGAGE/{program abbreviation}/{year}/{three-digit sequence}`. The authorized format, sequence scope, and signer/approval requirements must be confirmed.

### 5.6 Dosen Wali reporting

1. Admin selects program, cohort, and reporting period.
2. System groups students by assigned Dosen Wali and generates a per-advisor report.
3. Each report includes student NPM and name, EAC by pillar, total EAC, completion status, and finalization status.
4. Reports are made available only to the assigned Dosen Wali and authorized Admin; PDF email delivery is an optional channel.
5. Report generation and delivery are logged.

The supplied scripts use the current month/year as the report period. The web application should use an explicitly selected semester/reporting period instead.

## 6. Functional requirements

Priorities: **P0** = required for MVP; **P1** = important follow-on or confirm during discovery.

| ID | Priority | Requirement |
|---|---|---|
| FR-01 | P0 | Authenticate students and staff and enforce role, program, cohort, and advisee-level data access on every page and operation. |
| FR-02 | P0 | Maintain student records including NPM, name, study program, cohort, student email, Dosen Wali, enrollment/active status, and legacy source reference where applicable. |
| FR-03 | P0 | Provide each student a persistent portfolio with activity history, evidence, status, reviewer feedback, approved points, and change history. |
| FR-04 | P0 | Require activity category/pillar, activity date, description, and policy-required evidence before submission. Support secure evidence upload; accept external evidence links only if approved by FTR. |
| FR-05 | P0 | Enforce configurable submission and correction windows, including the handbook's one-year evidence-age rule; display the applicable deadline and explain blocked submissions. |
| FR-06 | P0 | Calculate EAC from a versioned activity catalogue and applicable cohort policy. Do not count unreviewed, rejected, or otherwise unverified activity in verified totals. |
| FR-07 | P0 | Show students total EAC, per-pillar EAC, pending/revision counts, cohort-specific thresholds, missing requirements, and a clear completion status. |
| FR-08 | P0 | Give Admin Prodi a sortable/filterable review queue and evidence viewer. Admin can mark `Valid`, request correction/mark `Tolak` with a required reason, or return to review. |
| FR-09 | P0 | Notify students of submission, decision, correction request, deadline, finalization, and document issuance through in-app status and an approved notification channel. |
| FR-10 | P0 | Give Admin Prodi a roster dashboard with cohort totals, EAC status, pending count, last-updated time, finalization status, and exception/access indicators. |
| FR-11 | P0 | Support per-student and batch operations with previews, confirmation, progress, per-record results, and safe retry. Repeated jobs must not create duplicate submissions, letters, emails, or serial numbers. |
| FR-12 | P0 | Allow authorized staff to finalize a student record, snapshot its verified data, prevent ordinary student edits, and log any later reopen/unfinalize action and reason. |
| FR-13 | P0 | Generate a previewable, downloadable official EAC PDF containing the approved student totals and only verified activity details; issue it individually or in a batch and record delivery/archive status. |
| FR-14 | P0 | Allocate unique sequential certificate numbers atomically and retain the number, format version, issuance timestamp, PDF, and recipient for audit. |
| FR-15 | P0 | Generate Dosen Wali summaries by assigned advisor, program, cohort, and selected reporting period, with web and/or PDF output. |
| FR-16 | P0 | Generate semester aggregate reports, support Deputy Dean approval/return with comments, and preserve the approved report version. |
| FR-17 | P0 | Support publication/export of approved achievements using NPM and verified points without student names, subject to approval and configured audience. |
| FR-18 | P0 | Export or archive validated records and reports to the designated FTR/DITMAWA destination, with a record of what was exported and when. |
| FR-19 | P0 | Provide authorized policy administration for activity catalogue, EAC values, cohort thresholds, required activities, evidence rules, deadlines, and effective dates. Policy changes must be versioned and auditable. |
| FR-20 | P0 | Support a controlled import/cutover for student rosters and existing portfolio status/score data; preserve original identifiers and report rows that could not be imported. Evidence-file migration scope must be decided before cutover. |
| FR-21 | P1 | Provide an authorized exception workflow for activities not in the catalogue, based on the handbook's provision that the Dean determines unlisted activity valuation. Record approver, rationale, points, and policy version. |
| FR-22 | P1 | Provide a technical status/operations page for failed email, report, PDF, import, and archive jobs, with safe retry and actionable error detail for authorized staff. |

## 7. Business rules

### 7.1 EAC and graduation eligibility

- ENGAGE is a graduation/yudisium requirement for FTR students.
- The handbook sets a 70 EAC overall minimum, with year-one and year-two-to-four components.
- Year one: SIAP = 5 EAC and First Year Experience (FYE) = 15 EAC, for 20 EAC.
- Year two through year four: at least 50 EAC, distributed across the four pillars.
- For applicable newer cohorts, minimum pillar points are Intellectual 10, Leadership 10, Social 15, and Competitive 15.
- Cohort rules vary; see the cohort table below. The system must select rules by cohort and effective policy version, not by hard-coded spreadsheet formulas.
- Multiple relevant pillars may recognize one activity if policy permits and the activity is not a course activity. Duplicate recognition of MBKM/MBKM Berdampak work is prohibited except for competition achievements and article-related activities.
- Pending, rejected, or unverified activities do not count toward verified totals or official letters.

### 7.2 Cohort thresholds found in the sources

| Cohort | Handbook rule | Script rule / discrepancy |
|---|---|---|
| 2021 and 2022 | At least 23 total EAC from any pillar | Scripts apply 23 for all cohorts up to 2022 |
| 2023 | At least 35 total EAC from any pillar | Script applies 35 |
| 2024 | At least 52 total EAC from any pillar | Script applies 52 |
| 2025 | At least 70 total and pillar minima: 10 Intellectual, 10 Leadership, 15 Social, 15 Competitive | Script applies 70 and these minima; it also requires two unspecified `Valid` checks (`E17` and `E18`) |
| 2026 | Not specified in the supplied handbook | `code_adm_te.gs` formula applies the 2025 threshold, pillar minima, and the same two unspecified checks |

The 2025 rule above follows the handbook's threshold section and the scripts' formula. Final policy must be approved and represented as data in the new application. The source scripts use `Prestasi` for the fourth workbook sheet while the handbook calls the pillar `Kompetisi`; the product should preserve the official policy term and confirm the student-facing label.

### 7.3 Evidence and activity validity

- Every activity claim needs official evidence, such as a certificate and other supporting documentation where applicable.
- Certificates must be issued by a credible organization. For internal UNPAR activities, the handbook recognizes certificates issued/signed by DITMAWA, the Faculty, or the Study Program.
- For external activities, a certificate must be accompanied by relevant activity/organizer photos or suitable mass-media publication evidence.
- Activity evidence must be no more than one year old at submission, according to the handbook SOP.
- Activities tied to coursework are not eligible for EAC.
- MBKM/MBKM Berdampak activity already converted academically cannot be counted again, except for competition achievements and article-related activities.
- Activities not in the catalogue require an authorized policy decision; the handbook assigns this to the Dean.

### 7.4 Legacy data/status mapping

The Admin roster uses a positional A-Q layout: cohort/year (B), program (C), NPM (D), student email (E), student name (F), advisor name/email (G-H), generation status (I), student sheet link (J), total EAC (K), completion result (L), sync time (M), pending summary (N), final status (O), letter/PDF link (P), and Admin Prodi email (Q). Column A is not defined in the supplied guide. The web application must use named fields rather than positional columns.

Legacy labels include `Belum Ada`, `Terkirim`, `Valid`, `Tolak`, `Sudah Final`, `LULUS`, and `BELUM CUKUP`. The new system should use explicit workflow states and provide a documented mapping for any imported legacy values.

## 8. Data requirements

| Entity | Minimum data |
|---|---|
| Student | Stable internal ID, NPM, name, program, cohort, institutional email, advisor, active/withdrawn status |
| Activity catalogue item | Official name, pillar, description, EAC value, evidence rules, eligibility notes, effective date/version, active status |
| Cohort policy | Cohort range, overall threshold, per-pillar thresholds, required year-one/program activities, evidence-age rule, effective date/version |
| Activity submission | Student, category, pillar(s), event date, title/description, organizer/level/role where relevant, claimed references, computed EAC, submission version and timestamps |
| Evidence | File or approved link, type, issuer/source, upload/verification metadata, access controls, retention status |
| Review decision | Submission version, reviewer, status, decision timestamp, reason/comments, prior decision, correction deadline |
| Semester | Academic year/semester, submission and revision dates, review/approval/publish dates, status |
| Finalization / certificate | Final snapshot, authorized actor, reason, serial number, policy version, PDF, issuance/delivery/archive status |
| Reports and approvals | Scope, period, generated version, contents reference, approver, decision/comments, publication/export timestamps |
| Audit event | Actor, action, entity, before/after reference, timestamp, reason, request/job ID |

NPM is the existing student identifier in the source materials. Confirm whether it is unique across all programs and whether it is the official key for migration and reporting.

## 9. User experience requirements

- Primary interface language is Bahasa Indonesia; labels should match approved institutional terms.
- Student home screen prioritizes completion status, per-pillar progress, current submission window, actions needing attention, and feedback.
- Admin home screen prioritizes work needing review, cohort completion, overdue items, report/approval state, and failed jobs.
- Review screens place activity information, evidence, policy criteria, decision controls, and comments together.
- The application must make `Valid`, correction-required/`Tolak`, final, and graduation eligibility distinct and understandable.
- Users must be able to search/filter by NPM, student name, cohort, program, advisor, pillar, and workflow status where authorized.
- Bulk actions must clearly show the selected scope and affected record count before execution.
- Web pages must work on common desktop and mobile screen sizes. Confirm accessibility standard and browser support during technical discovery.

## 10. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 Security | Enforce least privilege and server-side authorization; students access only their own records, advisors only assigned advisees, and Admins only assigned program/cohorts. |
| NFR-02 Privacy | Treat NPM, student contact details, evidence, scores, and advisor reports as restricted education records. Do not expose evidence or names in public achievement announcements. |
| NFR-03 Auditability | Audit submissions, evidence changes, review decisions, policy changes, finalization, certificate numbering, report approvals, exports, and privileged access. |
| NFR-04 Integrity | Use transactions/atomic operations for status transitions, finalization snapshots, and certificate numbering. Prevent concurrent issuance of duplicate serials. |
| NFR-05 Reliability | Long-running batches must be asynchronous or resumable, show per-record outcomes, and be idempotent on retry. The legacy guide reports timeouts for batches over 50 students. |
| NFR-06 Data protection | Encrypt traffic and stored evidence, restrict downloadable report access, and define retention, backup, recovery, and deletion policies with FTR. |
| NFR-07 Availability | Define availability, backup, recovery-point, and recovery-time targets before production. |
| NFR-08 Performance | Set measurable page, search, report-generation, and batch-processing targets during pilot planning; report progress for operations that do not complete immediately. |
| NFR-09 Accessibility | Define and test an accessibility standard before launch, including keyboard use, semantic forms, and readable status indicators. |
| NFR-10 Localization | Store and display dates, academic periods, and official document text consistently in Indonesian locale and institutional timezone. |

## 11. Acceptance criteria

1. A student can create and submit an activity with required evidence and can see its submitted timestamp and status.
2. An Admin can verify an activity or return it with a reason; the student receives the decision, and only verified EAC enters verified totals.
3. A student can correct and resubmit during the configured window without losing the prior submission or review history.
4. The cohort rules for 2021-2024 produce the handbook totals of 23, 35, and 52 EAC respectively; the approved 2025+ rules enforce both total and pillar thresholds.
5. The system does not allow an unverified, rejected, duplicate, or disallowed MBKM claim to increase verified EAC.
6. An authorized Admin can finalize a student record; ordinary student edits are blocked afterward, and reopening requires an audited action.
7. A generated student PDF contains only the finalized verified record, and its number is unique under concurrent issuance.
8. A failed batch row can be retried without creating a duplicate PDF, email, archive record, or certificate number.
9. A Dosen Wali can access only assigned advisees and sees a report for the period selected by Admin.
10. A semester report cannot be published as approved until the configured approver has approved it; the public/portal export omits names and includes only NPM and approved points.
11. A staff member cannot access a different program's roster or student evidence by changing a URL or request parameter.
12. Roster import reports duplicates, invalid NPMs, missing required fields, and rejected rows before cutover.

## 12. Open questions and decisions required

1. **Current cohort policy:** What rule applies to 2026 and later cohorts? Does the 2025 four-pillar rule continue unchanged?
2. **Required activities:** What do script cells `E17` and `E18` represent, and are they mandatory for 2025/2026 or later cohorts?
3. **Fourth-pillar label:** Should the student-facing term be `Kompetisi`, `Prestasi`, or both with a canonical label?
4. **Workflow terminology:** Does `Tolak` mean final rejection, or a request for correction? Which decisions can be resubmitted and until when?
5. **Semester calendar:** Confirm submission/review/revision deadlines, especially the week-four revision check limited in the handbook to after UAS Genap.
6. **Semester governance:** Should Deputy Dean report approval, anonymized announcement, and DITMAWA archiving be implemented inside this website or integrated with other systems?
7. **Finalization conflict:** The Admin guide says finalization changes the student from Editor to Viewer, but the supplied `kunciFileMahasiswaMassal` function only applies sheet/range protections and removes editors from protected ranges. What is the required web behavior and who may reopen a finalized record?
8. **Completion labels:** Which official label is authoritative (`CUKUP`, `LULUS`, or another status), and does yudisium eligibility require any condition beyond EAC?
9. **Certificate governance:** Confirm official template, signer, approval, numbering scope/reset rules, date format, and whether reissue preserves or replaces a number.
10. **Identity and authorization:** Confirm institutional identity provider, Admin role provisioning, program scope, Dosen Wali assignment source, and account offboarding process.
11. **Migration:** Which historical spreadsheets, evidence files, review comments, and issued PDFs must be imported? The supplied source files contain no student roster or portfolio data.
12. **Evidence storage:** May students upload files to the website, or must evidence remain in institution-managed Google Drive? Set file types, size limits, retention, and access rules.
13. **Notification and archive integrations:** Confirm email sender, student-portal announcement destination, DITMAWA archive destination, and delivery-failure handling.
14. **Scale and service targets:** Confirm active student count, expected submission volume, peak review workload, availability, performance, backup, and recovery targets.

## Appendix A. EAC catalogue in the supplied handbook

The following values are transcribed from the 2025 handbook. They should be loaded as a versioned catalogue only after FTR confirms they remain current.

### First-year activities

| Activity | EAC |
|---|---:|
| SIAP Universitas | 5 |
| First Year Experience | 15 |

### Intellectual pillar

| Activity | EAC |
|---|---:|
| International workshop/seminar - speaker | 5 |
| International workshop/seminar - moderator | 4 |
| International workshop/seminar - participant | 1 |
| National workshop/seminar - speaker | 4 |
| National workshop/seminar - moderator | 3 |
| National workshop/seminar - participant | 1 |
| Local workshop/seminar - speaker | 3 |
| Local workshop/seminar - moderator | 2 |
| Local workshop/seminar - participant | 1 |
| Scientific research assistant | 10 |
| Campus program co-facilitator assistant | 5 |
| Laboratory staff assistant | 5 |
| Assistant coordinator | 7 |
| Teaching module author/preparer | 5 |
| National journal article | 10 |
| International journal article | 15 |
| Mass-media/popular article | 5 |
| DIKTI program proposal submitted | 5 |
| DIKTI program selected | 10 |
| Patent registration | 10 |
| Published/performed and recognized song or dance work | 7 |
| National competition jury/coach | 4 |
| International competition jury/coach | 5 |
| Factory visit - 1 location | 5 |
| Factory visit - 2 locations | 10 |
| Factory visit - 3 locations | 15 |

The handbook includes Bela Negara workshops under the workshop note.

### Leadership pillar

| Activity | EAC |
|---|---:|
| Committee chair, vice chair, secretary, or treasurer | 5 |
| Committee division coordinator | 3 |
| Committee member | 2 |
| Ormawa chair, vice chair, secretary, or treasurer | 8 |
| Ormawa field coordinator | 6 |
| Ormawa field staff | 4 |
| Ormawa member | 2 |
| Other local organization: chair/vice chair/secretary/treasurer | 5 |
| Other local organization: field coordinator | 3 |
| Other local organization: field staff | 2 |
| Other local organization: member | 1 |
| Other national organization: chair/vice chair/secretary/treasurer | 8 |
| Other national organization: field coordinator | 6 |
| Other national organization: field staff | 4 |
| Other national organization: member | 2 |
| Other international organization: chair/vice chair/secretary/treasurer | 10 |
| Other international organization: field coordinator | 8 |
| Other international organization: field staff | 6 |
| Other international organization: member | 4 |

### Social pillar

| Activity | EAC |
|---|---:|
| Blood donation | 2 |
| Community service under 1 month | 5 |
| Community service 1-3 months | 10 |
| Community service 3-6 months | 15 |
| Community service over 6 months | 20 |
| First Year Experience facilitator | 20 |

### Competitive pillar (named `Prestasi` in the legacy student-sheet scripts)

| Activity | EAC |
|---|---:|
| Internal study-program competition - winner | 10 |
| Internal study-program competition - participant | 5 |
| Internal UNPAR competition - winner | 15 |
| Internal UNPAR competition - participant | 10 |
| Regional competition - winner | 20 |
| Regional competition - participant | 15 |
| National non-BELMAWA competition - winner | 25 |
| National non-BELMAWA competition - participant | 20 |
| National BELMAWA competition - winner | 30 |
| National BELMAWA competition - participant | 25 |
| International competition - winner | 35 |
| International competition - participant | 30 |

## Appendix B. Source traceability

- [Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf](./Buku%20Pedoman_Program%20ENGAGE%20FTR%20UNPAR_A4.pdf): program purpose and graduation requirement (printed pp. 3-4), activity scoring and evidence criteria (printed pp. 4-8), semester SOP including submission, review, revision, approval, announcement, and archiving (printed p. 8).
- [🛠️ Panduan Penggunaan Dashboard ENGAGE (Admin Prodi).docx](./%F0%9F%9B%A0%EF%B8%8F%20Panduan%20Penggunaan%20Dashboard%20ENGAGE%20%28Admin%20Prodi%29.docx): Admin Prodi roster fields, Google Sheet generation, periodic review, status/feedback guidance, synchronization, finalization, PDF workflows, Dosen Wali reports, troubleshooting, and Drive folder operations.
- [code_adm_ti.gs](./code_adm_ti.gs), [code_adm_tk.gs](./code_adm_tk.gs), and [code_adm_te.gs](./code_adm_te.gs): generation, student notifications, monitoring, PDF letter generation, serial numbering, batch processing, sheet protection, advisor reports, and admin access repair. `code_adm_te.gs` additionally has a bulk formula/conditional-format repair menu item and 2025/2026 completion formula.

