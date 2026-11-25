"use client";

import type { ReactNode } from "react";
import Link from "next/link";

export const card =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
export const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
export const button =
  "rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
export const secondary =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50";
export const link = "font-medium text-teal-800 underline";

export type Choice = {
  id: string;
  name?: string;
  code?: string;
  full_name?: string;
  programme_open?: boolean;
  is_active?: boolean;
};
export type Scope = { programmes: Choice[]; terms: Choice[] };
export type DocumentRow = {
  id: string;
  number: string;
  name: string | null;
  kind: string;
  term: string;
  archived_at: string | null;
};
export const statusLabels: Record<string, string> = {
  draft: "Draf",
  submitted: "Terkirim",
  revision_requested: "Perlu revisi",
  approved: "Disetujui",
  rejected: "Ditolak",
  active: "Belum memenuhi syarat",
  finalized: "Difinalisasi",
  eligible: "Memenuhi syarat",
  pending_policy: "Menunggu aturan",
  reopened: "Dibuka kembali",
  pending: "Menunggu",
  failed: "Gagal",
  succeeded: "Berhasil",
  skipped: "Dilewati",
  queued: "Dalam antrean",
  done: "Terkirim",
  record: "Catatan EAC",
  advisor_recap: "Rekap Dosen Wali",
  term_report: "Laporan semester",
};

const errors: Record<string, string> = {
  authentication_required: "Masuk kembali untuk membuka halaman ini.",
  not_found: "Data tidak tersedia untuk peran atau cakupan ini.",
  invalid_request: "Periksa kembali format isian.",
  review_locked: "Pengajuan ini sudah tidak berada dalam antrean review.",
  review_reason_required: "Isi alasan keputusan.",
  review_score_required:
    "Pilih pilar dan masukkan jumlah poin untuk keputusan ini.",
  policy_reference_required:
    "Masukkan rujukan keputusan berwenang untuk pengecualian atau perubahan poin.",
  invalid_assignment: "Periksa mahasiswa, Dosen Wali, dan semester aktif.",
  invalid_term: "Pilih semester yang valid.",
  record_not_ready:
    "Kelayakan belum memenuhi syarat atau masih ada pengajuan yang harus diselesaikan.",
  record_not_finalized: "Finalisasi catatan terlebih dahulu.",
  reason_required: "Isi alasan untuk tindakan ini.",
  invalid_batch: "Pilih semester dan 1–100 catatan.",
  invalid_batch_scope: "Seluruh pilihan harus berasal dari program studi ini.",
  report_missing: "Admin Prodi perlu menyiapkan laporan terlebih dahulu.",
};

export function errorText(key: unknown) {
  if (typeof key !== "string") return "Operasi tidak dapat diselesaikan.";
  const indexed = /^roster_(invalid|duplicate):([0-9]+)$/.exec(key);
  if (indexed)
    return `Impor dibatalkan. Baris ${indexed[2]} ${indexed[1] === "duplicate" ? "berisi NPM atau akun duplikat" : "tidak valid"}.`;
  return Object.hasOwn(errors, key)
    ? errors[key]
    : "Operasi tidak dapat diselesaikan. Coba lagi.";
}

async function call(body: object, signal?: AbortSignal) {
  const response = await fetch("/api/operations", {
    method: "POST",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(errorText(problem?.error));
  }
  return response;
}

export async function request<T>(body: object, signal?: AbortSignal) {
  return (await (await call(body, signal)).json()) as T;
}

export async function preview(body: object) {
  const response = await call(body);
  const blob = await response.blob();
  if (
    !blob.size ||
    response.headers.get("Content-Type") !== "application/pdf"
  ) {
    throw new Error("Pratinjau PDF belum tersedia.");
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.download = "pratinjau-eac.pdf";
  anchor.href = url;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function PortalLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-950 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <header>
          <Link href="/" className={link}>
            EACcelerate
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {title}
          </h1>
        </header>
        {children}
      </div>
    </main>
  );
}

export function Feedback({
  error,
  message,
}: {
  error: string;
  message?: string;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="rounded-lg bg-teal-50 p-3 text-teal-950">
          {message}
        </p>
      )}
    </>
  );
}

export function Choices({
  label,
  value,
  choices,
  select,
}: {
  label: string;
  value: string;
  choices: Choice[];
  select: (id: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      <select
        value={value}
        onChange={(event) => select(event.target.value)}
        className={input}
      >
        <option value="">Pilih</option>
        {choices.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name ?? item.code ?? item.full_name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function DocumentList({ rows }: { rows: DocumentRow[] }) {
  if (!rows.length)
    return (
      <p className="text-sm text-slate-700">
        Belum ada dokumen pada cakupan ini.
      </p>
    );
  return (
    <ul className="divide-y divide-slate-200">
      {rows.map((doc) => (
        <li key={doc.id} className="flex flex-wrap justify-between gap-2 py-3">
          <div>
            <p className="font-semibold">
              {doc.number} · {statusLabels[doc.kind]}
            </p>
            <p className="text-sm text-slate-700">
              {[doc.name, doc.term].filter(Boolean).join(" · ")}
            </p>
          </div>
          {doc.archived_at ? (
            <a href={`/api/documents/${doc.id}`} className={link}>
              Unduh PDF
            </a>
          ) : (
            <span className="text-sm">Menunggu arsip</span>
          )}
        </li>
      ))}
    </ul>
  );
}
