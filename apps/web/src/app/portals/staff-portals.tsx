"use client";

import { useEffect, useState } from "react";
import {
  button,
  card,
  Choices,
  DocumentList,
  Feedback,
  input,
  link,
  request,
  secondary,
  statusLabels,
  type Choice,
  type DocumentRow,
  type Scope,
} from "./ui";

type ReportStudent = {
  npm: string;
  name: string;
  programme: string;
  total: number;
  status: string;
};
type AdvisorData = {
  terms: Choice[];
  students: ReportStudent[];
  recap?: { id: string; number: string; archived: boolean };
};
type Report = {
  status: "missing" | "prepared" | "approved";
  archived?: boolean;
  document_id?: string;
  approval_reason?: string;
  snapshot?: { students: ReportStudent[] };
};

function StudentRows({ students }: { students: ReportStudent[] }) {
  return students.length ? (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="border-b text-slate-700">
            {["NPM", "Mahasiswa", "Program studi", "EAC", "Status"].map(
              (header) => (
                <th key={header} scope="col" className="px-3 py-2">
                  {header}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.npm} className="border-b border-slate-100">
              <th scope="row" className="px-3 py-2 font-medium">
                {student.npm}
              </th>
              <td className="px-3 py-2">{student.name}</td>
              <td className="px-3 py-2">{student.programme}</td>
              <td className="px-3 py-2">{student.total}</td>
              <td className="px-3 py-2">
                {statusLabels[student.status] ?? student.status}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>Belum ada mahasiswa pada cakupan ini.</p>
  );
}

export function AdvisorPortal() {
  const [data, setData] = useState<AdvisorData>();
  const [term, setTerm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    request<AdvisorData>(
      { action: "advisor", term: term || null },
      abort.signal,
    )
      .then((result) => {
        setData(result);
        if (!term && result.terms[0]) setTerm(result.terms[0].id);
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, [term, version]);
  async function recap() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request({ action: "recap", term });
      setMessage("Rekap semester masuk antrean arsip.");
      refresh((value) => value + 1);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Feedback error={error} message={message} />
      <section className={`${card} grid gap-4`}>
        <Choices
          label="Semester bimbingan"
          value={term}
          choices={data?.terms ?? []}
          select={(value) => {
            setTerm(value);
            setData(undefined);
          }}
        />
        <StudentRows students={data?.students ?? []} />
        <div className="flex flex-wrap items-center gap-3">
          {data?.recap ? (
            data.recap.archived ? (
              <a className={link} href={`/api/documents/${data.recap.id}`}>
                Unduh {data.recap.number}
              </a>
            ) : (
              <span>Rekap {data.recap.number} menunggu arsip.</span>
            )
          ) : (
            <button
              className={button}
              onClick={() => void recap()}
              disabled={busy || !data?.students.length}
            >
              Siapkan rekap semester
            </button>
          )}
          <button
            className={secondary}
            onClick={() => refresh((value) => value + 1)}
          >
            Muat ulang
          </button>
        </div>
      </section>
    </>
  );
}

export function ReportPortal() {
  const [scope, setScope] = useState<Scope>();
  const [roles, setRoles] = useState<string[]>([]);
  const [programme, setProgramme] = useState("");
  const [term, setTerm] = useState("");
  const [report, setReport] = useState<Report>();
  const [version, refresh] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    Promise.all([
      request<Scope>({ action: "scope" }, abort.signal),
      fetch("/api/session", { cache: "no-store", signal: abort.signal }).then(
        async (value) => {
          if (!value.ok)
            throw new Error("Masuk kembali untuk melihat laporan.");
          return (await value.json()) as { roles: { role: string }[] };
        },
      ),
    ])
      .then(([data, session]) => {
        setScope(data);
        setProgramme(data.programmes[0]?.id ?? "");
        setTerm(
          data.terms.find((term) => term.is_active)?.id ??
            data.terms[0]?.id ??
            "",
        );
        setRoles(session.roles.map(({ role }) => role));
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (!programme || !term) return;
    const abort = new AbortController();
    request<Report>(
      { action: "report", programme, term, change: "read" },
      abort.signal,
    )
      .then(setReport)
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, [programme, term, version]);
  async function change(
    action: "prepare" | "approve",
    reason?: FormDataEntryValue | null,
  ) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      setReport(
        await request<Report>({
          action: "report",
          programme,
          term,
          change: action,
          reason: reason ?? undefined,
        }),
      );
      setMessage(
        action === "approve"
          ? "Laporan disetujui dan masuk antrean arsip."
          : "Laporan siap diverifikasi.",
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Feedback error={error} message={message} />
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <Choices
          label="Program studi"
          value={programme}
          choices={scope?.programmes ?? []}
          select={(value) => {
            setProgramme(value);
            setError("");
            setReport(undefined);
          }}
        />
        <Choices
          label="Semester"
          value={term}
          choices={scope?.terms ?? []}
          select={(value) => {
            setTerm(value);
            setError("");
            setReport(undefined);
          }}
        />
      </section>
      <section className={`${card} grid gap-4`}>
        <h2 className="text-lg font-semibold">Verifikasi laporan semester</h2>
        {report?.status === "missing" && (
          <>
            <p>Belum ada laporan semester pada cakupan ini.</p>
            {roles.includes("programme_admin") && (
              <button
                onClick={() => void change("prepare")}
                className={`${button} w-fit`}
                disabled={busy}
              >
                Siapkan laporan
              </button>
            )}
          </>
        )}
        {report?.snapshot && (
          <>
            <p>
              {report.status === "approved"
                ? "Disetujui"
                : "Menunggu verifikasi Deputi Dekan"}
            </p>
            <StudentRows students={report.snapshot.students} />
            {report.status === "prepared" && roles.includes("deputy_dean") && (
              <form
                className="grid gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void change(
                    "approve",
                    new FormData(event.currentTarget).get("reason"),
                  );
                }}
              >
                <label className="text-sm font-semibold">
                  Catatan verifikasi
                  <textarea
                    name="reason"
                    maxLength={1500}
                    required
                    rows={3}
                    className={input}
                  />
                </label>
                <button disabled={busy} className={`${button} w-fit`}>
                  Setujui laporan
                </button>
              </form>
            )}
            {report.approval_reason && <p>Catatan: {report.approval_reason}</p>}
            {report.document_id &&
              (report.archived ? (
                <a
                  className={link}
                  href={`/api/documents/${report.document_id}`}
                >
                  Unduh laporan PDF
                </a>
              ) : (
                <p>Laporan menunggu arsip.</p>
              ))}
          </>
        )}
        <button
          className={`${secondary} w-fit`}
          onClick={() => refresh((value) => value + 1)}
        >
          Muat ulang
        </button>
      </section>
    </>
  );
}

export function InsightsPortal() {
  const [rows, setRows] = useState<
    {
      programme: string;
      cohort: number;
      students: number;
      finalized: number | null;
    }[]
  >();
  const [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    request<NonNullable<typeof rows>>({ action: "insights" }, abort.signal)
      .then(setRows)
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, []);
  return (
    <>
      <Feedback error={error} />
      <section className={card}>
        <h2 className="text-lg font-semibold">
          Ringkasan per program studi dan angkatan
        </h2>
        <p className="mt-1 text-sm text-slate-700">
          Kelompok dengan kurang dari lima mahasiswa tidak ditampilkan.
        </p>
        {rows &&
          (rows.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr>
                    {[
                      "Program studi",
                      "Angkatan",
                      "Jumlah mahasiswa",
                      "Difinalisasi",
                    ].map((header) => (
                      <th scope="col" key={header} className="p-2">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      className="border-t"
                      key={`${row.programme}-${row.cohort}`}
                    >
                      <th scope="row" className="p-2 font-medium">
                        {row.programme}
                      </th>
                      <td className="p-2">{row.cohort}</td>
                      <td className="p-2">{row.students}</td>
                      <td className="p-2">
                        {row.finalized ?? "Disembunyikan"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4">
              Tidak ada kelompok yang memenuhi ambang publikasi.
            </p>
          ))}
      </section>
    </>
  );
}

export function DocumentsPortal() {
  const [rows, setRows] = useState<DocumentRow[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    request<DocumentRow[]>(
      { action: "documents", programme: null, query },
      abort.signal,
    )
      .then(setRows)
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, [query]);
  return (
    <>
      <Feedback error={error} />
      <section className={card}>
        <form
          className="mb-4 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            setQuery(
              String(new FormData(event.currentTarget).get("query") ?? ""),
            );
          }}
        >
          <label className="text-sm font-semibold">
            Nomor, nama, NPM, atau semester
            <input name="query" className={input} maxLength={120} />
          </label>
          <button className={button}>Cari dokumen</button>
        </form>
        <DocumentList rows={rows} />
      </section>
    </>
  );
}
