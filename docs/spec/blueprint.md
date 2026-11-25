# EACcelerate — Project Blueprint

**Status:** Draft keputusan arsitektur untuk pilot  
**Metode:** Specification-Driven Development (SDD)  
**Sumber otoritatif kebijakan:** `Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf` beserta SK Dekan di dalamnya  
**Dokumen turunan:** `ENGAGE-EACcelerate-PRD.md`, `docs/spec/requirements.md`, `docs/spec/design.md`, dan `docs/spec/task.md`

## 1. Keputusan utama

EACcelerate dibangun sebagai aplikasi web full-stack dengan **Next.js + TypeScript + Supabase**, dengan **Google Workspace UNPAR sebagai identitas institusional**. Google Workspace bukan database utama dan bukan tempat mahasiswa mengisi workbook.

| Area | Keputusan | Alasan |
| --- | --- | --- |
| Frontend dan server application | Next.js + TypeScript | Satu codebase untuk UI, server actions/API, validasi, dan halaman berbasis peran. |
| UI styling | Tailwind CSS | Styling responsif dan konsisten untuk dashboard serta alur formulir. |
| Database utama | Supabase PostgreSQL | Data EAC bersifat relasional dan perlu transaksi, audit, policy versioning, serta query laporan. |
| Authentication | Google OAuth dengan pembatasan domain `@unpar.ac.id`, melalui Supabase Auth | Hanya akun institusi UNPAR dapat masuk; aplikasi tidak menyimpan password mahasiswa. |
| Authorization | Backend authorization + Supabase Row Level Security (RLS) | RLS mencegah kebocoran data pada database; backend memvalidasi aksi bisnis sensitif. |
| Evidence file | Supabase Storage private bucket | Bukti tidak menjadi URL publik dan dapat dipagari kebijakan akses per mahasiswa/Admin. |
| Email | Adapter Google Workspace/Gmail | Tetap sesuai kanal operasional kampus; event dicatat dahulu agar email tidak duplikat. |
| PDF dan arsip | Server-side PDF renderer + private archive storage; Google Drive adapter opsional | Dokumen resmi berasal dari snapshot data final dan tidak bergantung pada spreadsheet mahasiswa. |
| Background processing | Worker/job queue dan outbox | Finalisasi massal, render PDF, dan email dapat diteruskan setelah kegagalan parsial. |
| Deployment pilot | Vercel untuk Next.js + Supabase managed project | Cepat untuk pilot; keputusan produksi mengikuti kebijakan TI/privasi UNPAR. |

## 2. Prinsip SDD

Dokumen spesifikasi adalah kontrak sebelum kode. Perubahan aplikasi hanya boleh dilakukan setelah perubahan yang bersesuaian dicatat di dokumen spesifikasi.

Urutan sumber kebenaran:

1. `Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf` dan SK Dekan terlampir — satu-satunya sumber kebijakan EAC.
2. `requirements.md` — terjemahan kebutuhan produk dari pedoman, bukan pembuat kebijakan baru.
3. `design.md` — bagaimana sistem memenuhi kebutuhan tanpa melanggar batas akses/integritas.
4. `task.md` — unit kerja dan dependensi implementasi.
5. Kode, migration, dan test — implementasi yang harus membuktikan dokumen di atas.

Aturan perubahan:

- Perubahan kebijakan EAC dimulai dari revisi atau keputusan berwenang atas pedoman; kemudian diterjemahkan ke `requirements.md`, bukan dari kode atau konfigurasi database.
- Perubahan state, data model, API, integrasi, atau akses dimulai dari `design.md`.
- Pekerjaan implementasi baru harus masuk ke `task.md` dengan dependency dan definisi selesai.
- Pull request/commit harus menyebut requirement dan task yang dipenuhi, serta test perilaku yang membuktikannya.
- Ketidakjelasan kebijakan menghasilkan status `pending_policy`; tidak boleh diselesaikan dengan asumsi dalam kode.

## 3. Scope pilot yang disarankan

Pilot menggunakan satu Program Studi dan seluruh angkatan aktifnya, tanpa memigrasikan workbook historis.

### In scope pilot

- Login akun Google `@unpar.ac.id`.
- Role Student, Programme Admin, dan Academic Advisor/Dosen Wali.
- Roster mahasiswa dan penugasan Dosen Wali.
- Katalog kegiatan dan policy versioning.
- Pengajuan kegiatan/bukti, review Admin, revisi, dan progress EAC.
- Perhitungan kelayakan untuk aturan angkatan yang sudah dikonfirmasi.
- Finalisasi, pratinjau, PDF resmi, dan arsip.
- Rekap Dosen Wali per periode.
- Audit trail, batch retry, dan notifikasi email idempoten.

### Deferred until policy/operational approval

- Akses stakeholder eksternal dan dashboard publik/agregat.
- Integrasi Drive produksi, jika private archive Supabase sudah memenuhi kebutuhan arsip.
- Persetujuan Deputi Dekan dan penyerahan DITMAWA otomatis.
- Aturan SIAP/FYE, angkatan setelah 2025, MBKM, lintas pilar, dan usia sertifikat yang belum ditetapkan secara tertulis.
- Migrasi data EAC historis.

## 4. Authentication dan authorization blueprint

### Authentication

1. Pengguna memilih **Sign in with Google**.
2. Auth callback hanya menerima identitas dengan email terverifikasi dan domain `unpar.ac.id`.
3. Aplikasi mencari profil pengguna berdasarkan email institusi.
4. Jika belum ada profil/penugasan, pengguna ditolak dengan pesan meminta menghubungi Admin Prodi.
5. Session menyimpan identitas minimum; peran dan cakupan otorisasi selalu dibaca dari basis data aplikasi.

### Authorization

| Role | Read | Write |
| --- | --- | --- |
| Student | Record dan documents diri sendiri | Draft/submission diri sendiri sebelum terkunci. |
| Programme Admin | Programme/cohort yang ditugaskan | Roster, catalogue, review, finalisation, batch, reports dalam scope. |
| Dosen Wali | Mahasiswa bimbingan | Tidak dapat mengubah submission atau score. |
| Deputy Dean | Laporan scope penugasan | Verifikasi/persetujuan laporan saja. |
| Manager | Aggregate yang disetujui | Tidak ada perubahan data individu. |

Tidak ada peran yang mendapat akses hanya karena alamat emailnya diketahui. Setiap endpoint dan server action harus memeriksa actor, aksi, resource, programme, dan penugasan.

## 5. Data and workflow blueprint

### Minimal data boundary

```text
User ── RoleAssignment ── Programme
Student ── AdvisorAssignment ── User
Student ── EacRecord ── PolicyVersion
EacRecord ── Submission ── Evidence
Submission ── ReviewDecision
EacRecord ── Document
BatchJob ── BatchItem
OutboxEvent + AuditEvent
```

### Submission workflow

```text
Draft → Submitted → [Approved | Rejected | Revision Requested]
                       ↑                    │
                       └────────────────────┘
```

Hanya `Approved` memberi poin. Submission yang masuk finalised record menjadi `Locked`; perubahan berikutnya memerlukan `Reopen` beralasan oleh Admin yang berwenang.

### Eligibility workflow

```text
Approved submissions
       │
Policy evaluator
       ├─ missing/incomplete rule → Pending Policy
       ├─ shortfall exists         → Active
       └─ all confirmed rules met  → Eligible → Finalized
```

Finalisasi menjalankan evaluasi sekali lagi dalam transaksi, membuat snapshot policy dan submission yang disetujui, lalu mengunci record. PDF resmi selalu dibuat dari snapshot final tersebut.

### Notification and document workflow

```text
Business decision → Database transaction → Outbox event → Worker
                                                       ├─ render/archive PDF
                                                       └─ send email
```

Setiap event memiliki idempotency key. Jika worker gagal, retry hanya memproses event yang belum berhasil; email/PDF yang sudah berhasil tidak diulangi.

## 6. Supabase project configuration

### Required services

- PostgreSQL database dengan migration yang disimpan di repository.
- Supabase Auth dengan Google provider.
- Site URL dan callback URLs untuk local, preview, dan production.
- Private Storage buckets: `evidence`, `official-documents`, dan `previews`.
- RLS aktif pada semua tabel aplikasi dan Storage buckets.
- Environment variables hanya di server/deployment environment; service role key tidak pernah dikirim ke browser.

### Required policies

- Student hanya dapat membaca/menulis row miliknya sesuai lifecycle submission.
- Admin hanya dapat mengakses data programme yang ada pada `RoleAssignment`.
- Advisor hanya dapat membaca mahasiswa yang ada pada `AdvisorAssignment`.
- Official documents dan evidence hanya dikembalikan melalui authorized download/signing flow.
- Client tidak pernah mempunyai policy untuk finalise, allocate document number, send email, atau mutate audit events.

## 7. Google Workspace configuration

Google Workspace digunakan untuk identitas, dan secara bertahap untuk notifikasi/arsip jika disetujui.

| Integration | Pilot | Prasyarat |
| --- | --- | --- |
| Google OAuth | Required | OAuth consent screen, authorised domain, redirect URLs, pembatasan `@unpar.ac.id`. |
| Gmail sending | Optional after core workflow | Approved sender account, quota review, template email. |
| Drive archive | Optional | Folder owner, sharing/retention policy, service account or delegated identity. |
| Google Docs template | Optional | Approved template and renderer adapter. |

Tidak ada integrasi production yang diaktifkan sebelum akun pemilik, izin, quota, retention, dan proses revoke access ditentukan oleh UNPAR.

## 8. Quality gates before each increment

### Gate A — foundation

- Local application launches with isolated database.
- Migration can create a blank environment repeatedly.
- Lint, type check, and test command pass.

### Gate B — secure workflow

- Cross-student, cross-programme, and unassigned-advisor access tests fail safely.
- Policy evaluator has tests for confirmed and incomplete rules.
- Approval history and audit event are immutable to ordinary users.

### Gate C — official workflow

- Finalisation is transactional and locks source records.
- Preview creates no production email or final document.
- Publish creates exactly one document number, archive record, and notification event.
- Retry cannot duplicate PDF/email.

### Gate D — pilot readiness

- Full acceptance seam passes with fixture accounts.
- Accessibility review passes for login, submission, Admin review, and document access.
- Backup, incident, privacy, and integration ownership runbooks exist.
- Policy owner has confirmed all rules used by the pilot cohort.

## 9. Required decisions from UNPAR

Before production—not necessarily before local development—the project owner must decide:

1. Which `@unpar.ac.id` account types may log in and who administers role assignments.
2. Current official policy/SK version and unresolved EAC rules.
3. Authorised role/process for reopening finalised records.
4. Whether official PDF archival must be in Google Drive or can remain in controlled Supabase storage.
5. Sender mailbox, email templates, and email quota/approval process.
6. Data retention, evidence retention, backup, and privacy approval requirements.
7. Production hosting owner, billing owner, and incident contact.

## 10. Development protocol

For every task in `task.md`:

1. Confirm it traces to a requirement.
2. Add or update design details only if the existing design is insufficient.
3. Write a failing behavior test at the highest practical seam.
4. Implement the smallest change that passes.
5. Run type check, lint, and relevant tests.
6. Review the diff against requirement, design, and privacy rules.

Context7 should be used for current framework, Supabase, and Google integration documentation when implementation begins. The Matt Pocock workflow should be used to keep tasks dependency-aware, test-first, and reviewed against this specification.
