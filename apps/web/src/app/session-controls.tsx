"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { AppSession } from "@/lib/server/access";

const roleNames = {
  student: "Mahasiswa",
  programme_admin: "Admin Prodi",
  advisor: "Dosen Wali",
  deputy_dean: "Deputi Dekan",
  manager: "Pengelola",
};

const portals = {
  student: ["/mahasiswa", "Dashboard mahasiswa"],
  programme_admin: ["/admin", "Admin Prodi"],
  advisor: ["/dosen-wali", "Dashboard Dosen Wali"],
  deputy_dean: ["/laporan", "Laporan semester"],
  manager: ["/analitik", "Analitik fakultas"],
} as const;

export function SessionControls({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AppSession | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/session", { signal: abort.signal })
      .then(async (response) => {
        if (response.status === 401) return null;
        if (!response.ok) throw new Error("Session unavailable");
        return (await response.json()) as AppSession;
      })
      .then(setSession)
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => abort.abort();
  }, []);

  if (failed)
    return <p role="alert">Sesi tidak dapat diperiksa. Muat ulang halaman.</p>;
  if (session === undefined) return <p role="status">Memeriksa sesi…</p>;
  if (!session) return children;

  const roles = [...new Set(session.roles.map(({ role }) => roleNames[role]))];
  return (
    <div>
      <p className="font-semibold">{session.full_name}</p>
      <p className="mt-1 text-sm text-slate-600">{roles.join(", ")}</p>
      <nav
        className="mt-4 flex flex-wrap gap-2"
        aria-label="Portal sesuai peran"
      >
        {[...new Set(session.roles.map(({ role }) => role))].map((role) => (
          <Link
            key={role}
            href={portals[role][0]}
            className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white"
          >
            {portals[role][1]}
          </Link>
        ))}
        <Link
          href="/dokumen"
          className="rounded-lg border border-slate-300 px-4 py-2 font-medium"
        >
          Dokumen
        </Link>
      </nav>
      <form action="/auth/logout" method="post">
        <button className="mt-4 rounded-lg border border-slate-300 px-4 py-2 font-medium">
          Keluar
        </button>
      </form>
    </div>
  );
}
