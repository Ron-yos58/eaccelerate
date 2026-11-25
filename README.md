# EACcelerate

Full-stack ENGAGE Activity Credit application for FTR UNPAR. The official
ENGAGE handbook and its attached Dean's Decree are the sole source of EAC
policy; see `docs/spec/` for the product requirements, design, and task graph.

## Run locally

Use an up-to-date Node.js 22 LTS release and pnpm 11.

```powershell
Set-Location apps/web
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
```

Open <http://127.0.0.1:3000>. Choose a fictional student, Admin Prodi, or
Dosen Wali. The example environment enables local sign-in in development and
the dev server listens only on loopback. Restarting the server clears the
in-memory database and sessions. Local sign-in and its cookies are ignored
in production.

After signing in as the fictional student, open **Dashboard mahasiswa**.
Pick an active term, save an activity draft, then upload its evidence and
send the submission. Local uploads disappear when the development server
restarts. The fictional Admin, Dosen Wali, Deputy Dean, and manager accounts
exercise the remaining pilot. See the [pilot runbook](docs/spec/pilot-runbook.md)
for the complete test journey, deployment configuration, and batch recovery.

## Google UNPAR sign-in

1. Apply the migrations in `supabase/migrations/` to a Supabase project, without
   the fictional seed. Configure Google as the sole sign-in provider for this
   project. Create the Google OAuth client for the approved UNPAR Workspace,
   and register the Supabase Auth callback URL in that client.
2. In Supabase Auth, configure the application site URL and allow its exact
   `/auth/callback` URL. Set `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
   and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the web environment. Use HTTPS outside
   loopback. The app uses the publishable/anon key and the caller's session.
3. Before login, provision the user's normalized campus email in
   `public.app_users` and grant the appropriate `public.role_assignments`
   through a trusted administrator. Admin Prodi requires a programme ID.
   A verified first Google sign-in binds the existing profile. A profile
   linked to a different Auth UUID needs administrator review.
4. For evidence storage, set `SUPABASE_SERVICE_ROLE_KEY` only in the server
   environment. The migration creates the private `evidence` bucket. Keep
   it private and preserve the server-only access model.

See [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
for provider and callback setup.

## Quality commands

Run these from `apps/web`:

```powershell
pnpm test
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
pnpm test:website
```

The test suite applies the SQL under `supabase/migrations/` to isolated
PGlite databases with simulated Auth claims. The tests cover the application
access rules. Verify the real provider callback against the configured
Supabase and UNPAR project before the pilot.

## Specification-driven development

Update the matching document in `docs/spec/` before changing behavior, data
state, authorization, or integrations. Keep EAC policy decisions traceable to
`Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf` and the attached SK Dekan.
