# EACcelerate pilot runbook

## Run the test website

Use Node.js 22 LTS or newer and pnpm 11. From the repository root:

```powershell
Set-Location apps/web
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
```

Open <http://127.0.0.1:3000>. Use the fictional roles in the login dropdown.
This instance listens on loopback. The database, files, sessions, and email
capture live in memory and reset when the server restarts.

1. As **Mahasiswa Teknik Industri**, save an international competition entry
   using the catalogue choice **Kompetisi-Internasional-Juara**, upload a test
   certificate, and submit. The demo student is in cohort 2021. The 35-point
   entry is enough for the 23-point threshold after approval.
2. As **Admin Prodi Teknik Industri**, open the review queue, inspect the
   evidence, and approve with a reason. Try requesting a revision on another
   submission and confirm the student sees the note.
3. In **Dokumen dan antrean**, download a preview, finalise the record,
   publish it, then process the queue. Search the archive by NPM. The student
   can download the archived PDF from **Dokumen**.
4. As **Dosen Wali Teknik Industri**, prepare the term recap. Process the
   TI queue as Admin, then reload the recap page. The TK student should not
   appear in the TI advisor's view.
5. As Admin, prepare the semester report. As **Deputi Dekan**, verify and
   approve it. Process the archive queue as Admin. The **Pengelola Fakultas**
   view contains aggregate rows only.

## Automated checks

From `apps/web`, run `pnpm test`, `pnpm lint`, `pnpm format:check`,
`pnpm typecheck`, and `pnpm build`. Run `pnpm exec playwright install chromium`
then `pnpm test:website` for the browser pilot and automated accessibility
checks. On a workstation with Google Chrome, set `EAC_TEST_CHROME=1` to use it.

The API integration test simulates a failed archive write, retries it,
and checks document and notification uniqueness. CI runs the browser against
its own fixture server and saves the HTML report as a workflow artifact.

## Hosted staging and production

- Set up a separate Next.js Node hosting project with project root
  `apps/web` and an isolated Supabase project. Apply the migrations in
  order. Use approved test profiles and the Google auth configuration
  in the README. The loopback fixture mode is a local tool and stays off on
  hosted builds.
- Confirm access owners, Google OAuth consent, approved term windows, and
  unresolved policy treatment with UNPAR. The original Buku Pedoman ENGAGE
  and authorised decisions govern the versioned catalogue and thresholds.
- Keep the `evidence` and `official-documents` buckets private. Set the service
  credential only in the Node runtime. Exercise private uploads/downloads
  with approved test data and verify cross-role denials on staging.
- Verify the PDF template, authorisation to issue/reopen, document retention,
  backup and restore ownership, and the official report approval process
  before enabling operational publication. The included renderer is the pilot
  template.
- Configure a scheduler to POST to `/api/worker` with
  `Authorization: Bearer <EAC_WORKER_SECRET>`. The Admin can also process
  the queue for their assigned programme. Leave outbound mail configuration
  blank in staging unless the delivery provider and sender are approved and
  test recipients are explicitly provisioned.
- The optional email adapter uses Resend with a stable idempotency key. It
  stops auto-retry before the provider's 24-hour window expires. Verify
  delivery history before an operator reconciles a `manual_delivery_check`
  event. A queued mail item without provider configuration remains queued.
- Keep any public or external aggregate dashboard disabled until UNPAR has
  approved the audience and privacy rules. Only the signed-in manager view
  is included in this pilot.

## Recover an interrupted batch

Open **Dokumen dan antrean** and find the batch. A skipped item needs a
policy or review decision and can be queued with a new selection when ready.
For an archive or email failure, check storage/provider health and use
**Coba ulang yang gagal**. Already archived document numbers stay unchanged.
Keep official document and audit data intact during recovery.
