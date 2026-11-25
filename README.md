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

Open <http://localhost:3000>. Supabase credentials are optional for the T1
foundation; the application landing page runs without an external service.

## Quality commands

Run these from `apps/web`:

```powershell
pnpm test
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

The test suite applies the SQL under `supabase/migrations/` to isolated
in-memory PGlite databases. This covers fresh PostgreSQL schema setup without
Docker or production credentials. Supabase Auth and its platform-specific
access policies are covered by later tasks.

## Specification-driven development

Update the matching document in `docs/spec/` before changing behavior, data
state, authorization, or integrations. Keep EAC policy decisions traceable to
`Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf` and the attached SK Dekan.
