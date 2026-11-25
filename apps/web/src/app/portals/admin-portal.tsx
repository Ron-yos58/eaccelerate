"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { creditBuckets } from "@/lib/eac/eligibility";
import {
  button,
  card,
  Choices,
  DocumentList,
  Feedback,
  input,
  link,
  preview,
  request,
  secondary,
  statusLabels,
  type Choice,
  type DocumentRow,
  type Scope,
} from "./ui";

type Review = {
  id: string;
  title: string;
  student: string;
  npm: string;
  description: string;
  activity_date: string;
  activity_role: string;
  activity_level: string;
  duration: string;
  result: string;
  bucket: string;
  status: string;
  catalogueTitle: string | null;
  cataloguePoints: number | null;
  catalogueNote: string | null;
  outside_catalogue: boolean;
  course_related: boolean;
  mbkm_related: boolean;
  multi_pillar: boolean;
  external_organiser: boolean;
  evidence: { id: string; filename: string; kind: string }[];
  history: { status: string; note: string | null; occurredAt: string }[];
};
type RosterRow = {
  id: string;
  recordId: string;
  name: string;
  npm: string;
  email: string;
  year: number;
  status: string;
  advisorId: string | null;
  approvedTotal: number;
};
type Workspace = {
  terms: Choice[];
  advisors: Choice[];
  roster: RosterRow[];
  queue: Review[];
};
type Batch = {
  id: string;
  createdAt: string;
  items: {
    recordId: string;
    npm: string;
    number: string | null;
    state: string;
    reason: string | null;
    delivery: string | null;
  }[];
};
const tabs = ["Review", "Roster", "Dokumen dan antrean"] as const;

export function AdminPortal() {
  const [scope, setScope] = useState<Scope>();
  const [workspace, setWorkspace] = useState<Workspace>();
  const [programme, setProgramme] = useState("");
  const [term, setTerm] = useState("");
  const [tab, setTab] = useState<(typeof tabs)[number]>("Review");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [version, refresh] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingOnly, setPendingOnly] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    request<Scope>({ action: "scope" }, abort.signal)
      .then((data) => {
        setScope(data);
        setProgramme(data.programmes[0]?.id ?? "");
        setTerm(
          data.terms.find((item) => item.is_active)?.id ??
            data.terms[0]?.id ??
            "",
        );
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    if (!programme) return;
    const abort = new AbortController();
    Promise.all([
      request<Workspace>(
        { action: "workspace", programme, term: term || null },
        abort.signal,
      ),
      request<DocumentRow[]>(
        { action: "documents", programme, query },
        abort.signal,
      ),
      request<Batch[]>({ action: "batches", programme }, abort.signal),
    ])
      .then(([data, documentList, batchList]) => {
        setWorkspace(data);
        setDocs(documentList);
        setBatches(batchList);
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(failure.message);
      });
    return () => abort.abort();
  }, [programme, term, query, version]);

  async function mutate(run: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await run();
      setMessage(success);
      refresh((value) => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Operasi gagal.");
    } finally {
      setBusy(false);
    }
  }

  const send = (data: object, success: string) =>
    void mutate(() => request(data), success);
  const active = workspace?.terms.find((item) => item.id === term);
  function review(event: FormEvent<HTMLFormElement>, entry: Review) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const raw = String(data.get("points") ?? "");
    send(
      {
        action: "review",
        submission: entry.id,
        decision: data.get("decision"),
        reason: data.get("reason"),
        bucket: data.get("bucket") || undefined,
        points: raw ? Number(raw) : undefined,
        policyReference: data.get("policyReference") || undefined,
      },
      "Keputusan tersimpan.",
    );
  }
  function rosterImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rows = String(data.get("rows"))
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => {
        const [npm = "", name = "", email = "", year = ""] = line.split("\t");
        return { npm, name, email, year: Number(year) };
      });
    send(
      { action: "roster", programme, change: { type: "import", rows } },
      "Roster dan catatan EAC tersimpan.",
    );
  }
  const selectProgramme = (value: string) => {
    setProgramme(value);
    setWorkspace(undefined);
    setSelected([]);
  };
  const selectTerm = (value: string) => {
    setTerm(value);
    setWorkspace(undefined);
    setSelected([]);
  };

  return (
    <>
      <Feedback error={error} message={message} />
      <section
        className={`${card} grid items-end gap-4 sm:grid-cols-3`}
        aria-label="Cakupan Admin Prodi"
      >
        <Choices
          label="Program studi"
          value={programme}
          choices={scope?.programmes ?? []}
          select={selectProgramme}
        />
        <Choices
          label="Semester"
          value={term}
          choices={scope?.terms ?? []}
          select={selectTerm}
        />
        <Link href="/laporan" className={link}>
          Laporan semester
        </Link>
      </section>
      {!workspace ? (
        <p role="status">
          {programme
            ? "Memuat cakupan…"
            : "Pilih program studi yang ditugaskan."}
        </p>
      ) : (
        <>
          <nav aria-label="Bagian Admin Prodi" className="flex flex-wrap gap-2">
            {tabs.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
                className={tab === value ? button : secondary}
              >
                {value}
              </button>
            ))}
          </nav>
          {tab === "Review" && (
            <section className={card} aria-labelledby="review-queue">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="review-queue" className="text-lg font-semibold">
                  Antrean pengajuan
                </h2>
                <label className="text-sm">
                  <input
                    type="checkbox"
                    checked={pendingOnly}
                    onChange={(event) => setPendingOnly(event.target.checked)}
                  />{" "}
                  Hanya menunggu review
                </label>
              </div>
              {!workspace.queue.some(
                (entry) => !pendingOnly || entry.status === "submitted",
              ) && (
                <p className="mt-3">Tidak ada pengajuan pada tampilan ini.</p>
              )}
              {workspace.queue
                .filter((entry) => !pendingOnly || entry.status === "submitted")
                .map((entry) => (
                  <details
                    key={entry.id}
                    className="mt-3 rounded-xl border border-slate-200 p-4"
                  >
                    <summary className="cursor-pointer font-semibold">
                      {entry.title} · {entry.npm} · {statusLabels[entry.status]}
                    </summary>
                    <p className="mt-2">
                      {entry.student} · {entry.activity_date} ·{" "}
                      {entry.activity_role} · {entry.activity_level}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap">
                      {entry.description}
                    </p>
                    <p className="mt-2 text-sm">
                      Pilar {entry.bucket} · Katalog{" "}
                      {entry.catalogueTitle ?? "di luar katalog"} ·{" "}
                      {entry.cataloguePoints ?? "—"} EAC
                    </p>
                    <p className="text-sm">
                      {[entry.duration, entry.result]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {(entry.outside_catalogue ||
                      entry.course_related ||
                      entry.mbkm_related ||
                      entry.multi_pillar ||
                      entry.catalogueNote) && (
                      <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-950">
                        Tinjau kebijakan.{" "}
                        {[
                          entry.outside_catalogue && "Di luar katalog",
                          entry.course_related && "Mata kuliah",
                          entry.mbkm_related && "MBKM",
                          entry.multi_pillar && "Beberapa pilar",
                          entry.catalogueNote,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {entry.external_organiser && (
                      <p className="mt-2 text-sm">
                        Penyelenggara di luar naungan UNPAR.
                      </p>
                    )}
                    <ul className="mt-2 list-disc pl-5 text-sm">
                      {entry.evidence.map((file) => (
                        <li key={file.id}>
                          <a
                            className={link}
                            href={`/api/student/submissions/${entry.id}/evidence?evidenceId=${file.id}`}
                          >
                            {file.filename}
                          </a>{" "}
                          ·{" "}
                          {file.kind === "certificate"
                            ? "Sertifikat"
                            : "Pendukung"}
                        </li>
                      ))}
                    </ul>
                    {entry.history.some((item) => item.note) && (
                      <ul className="mt-3 list-disc pl-5 text-sm">
                        {entry.history
                          .filter((item) => item.note)
                          .map((item, index) => (
                            <li key={index}>
                              {statusLabels[item.status]} · {item.note}
                            </li>
                          ))}
                      </ul>
                    )}
                    {entry.status === "submitted" && (
                      <form
                        className="mt-4 grid gap-3 sm:grid-cols-2"
                        onSubmit={(event) => review(event, entry)}
                      >
                        <label className="grid gap-1 text-sm font-semibold">
                          Keputusan
                          <select name="decision" className={input}>
                            <option value="approved">Setujui</option>
                            <option value="revision_requested">
                              Minta revisi
                            </option>
                            <option value="rejected">Tolak</option>
                          </select>
                        </label>
                        <label className="grid gap-1 text-sm font-semibold">
                          Rujukan kebijakan untuk pengecualian
                          <input
                            name="policyReference"
                            maxLength={240}
                            className={input}
                          />
                        </label>
                        <label className="grid gap-1 text-sm font-semibold">
                          Pilar jika disesuaikan
                          <select name="bucket" className={input}>
                            <option value="">Pakai katalog</option>
                            {creditBuckets.map((item) => (
                              <option key={item}>{item}</option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 text-sm font-semibold">
                          Poin jika disesuaikan
                          <input
                            name="points"
                            type="number"
                            min="0"
                            max="1000"
                            className={input}
                          />
                        </label>
                        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">
                          Alasan keputusan
                          <textarea
                            name="reason"
                            className={input}
                            maxLength={1500}
                            required
                          />
                        </label>
                        <button className={button} disabled={busy}>
                          Simpan keputusan
                        </button>
                      </form>
                    )}
                  </details>
                ))}
            </section>
          )}
          {tab === "Roster" && (
            <section className={card} aria-labelledby="roster-title">
              <h2 id="roster-title" className="text-lg font-semibold">
                Roster dan Dosen Wali
              </h2>
              {active && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span>
                    Penerimaan pengajuan{" "}
                    {active.programme_open ? "terbuka" : "tertutup"}
                  </span>
                  <button
                    type="button"
                    className={secondary}
                    disabled={busy || !active.is_active}
                    onClick={() =>
                      send(
                        {
                          action: "roster",
                          programme,
                          change: {
                            type: "term",
                            termId: term,
                            open: !active.programme_open,
                          },
                        },
                        "Status semester program studi diperbarui.",
                      )
                    }
                  >
                    {active.programme_open
                      ? "Tutup pengajuan"
                      : "Buka pengajuan"}
                  </button>
                </div>
              )}
              <form className="mt-4 grid gap-2" onSubmit={rosterImport}>
                <label className="text-sm font-semibold">
                  Impor roster (empat kolom tab: NPM, nama, email UNPAR,
                  angkatan)
                  <textarea
                    name="rows"
                    rows={4}
                    required
                    className={`${input} mt-1 font-mono`}
                  />
                </label>
                <button className={`${button} w-fit`} disabled={busy}>
                  Impor roster
                </button>
              </form>
              <ul className="mt-4 divide-y divide-slate-200">
                {workspace.roster.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-semibold">
                        {row.name} · {row.npm}
                      </p>
                      <p className="text-sm">
                        Angkatan {row.year} · {row.approvedTotal} EAC
                      </p>
                    </div>
                    <form
                      key={`${term}-${row.advisorId}`}
                      className="flex flex-wrap items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        send(
                          {
                            action: "roster",
                            programme,
                            change: {
                              type: "assign",
                              studentId: row.id,
                              advisorId: data.get("advisor"),
                              termId: term,
                            },
                          },
                          "Dosen Wali tersimpan.",
                        );
                      }}
                    >
                      <label className="text-sm">
                        Dosen Wali untuk {row.name}
                        <select
                          name="advisor"
                          className={input}
                          defaultValue={row.advisorId ?? ""}
                          required
                        >
                          <option value="">Pilih</option>
                          {workspace.advisors.map((advisor) => (
                            <option key={advisor.id} value={advisor.id}>
                              {advisor.full_name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className={secondary}
                        disabled={busy || !active?.programme_open}
                      >
                        Tetapkan
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {tab === "Dokumen dan antrean" && (
            <div className="grid gap-5">
              <section className={card}>
                <h2 className="text-lg font-semibold">
                  Finalisasi catatan EAC
                </h2>
                <ul className="mt-3 divide-y divide-slate-200">
                  {workspace.roster.map((row) => (
                    <li key={row.recordId} className="grid gap-2 py-3">
                      <label className="font-semibold">
                        <input
                          type="checkbox"
                          checked={selected.includes(row.recordId)}
                          onChange={(event) =>
                            setSelected((ids) =>
                              event.target.checked
                                ? [...ids, row.recordId]
                                : ids.filter((id) => id !== row.recordId),
                            )
                          }
                        />{" "}
                        {row.npm} · {row.name}
                      </label>
                      <p className="text-sm">
                        {row.approvedTotal} EAC · {statusLabels[row.status]}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={secondary}
                          disabled={busy || !term}
                          onClick={() =>
                            void mutate(
                              () =>
                                preview({
                                  action: "record",
                                  record: row.recordId,
                                  term,
                                  change: "preview",
                                }),
                              "Pratinjau diunduh.",
                            )
                          }
                        >
                          Pratinjau PDF
                        </button>
                        {row.status !== "finalized" ? (
                          <button
                            className={button}
                            disabled={busy || !term}
                            onClick={() =>
                              send(
                                {
                                  action: "record",
                                  record: row.recordId,
                                  term,
                                  change: "finalize",
                                },
                                "Catatan dikunci.",
                              )
                            }
                          >
                            Finalisasi
                          </button>
                        ) : (
                          <button
                            className={button}
                            disabled={busy}
                            onClick={() =>
                              send(
                                {
                                  action: "record",
                                  record: row.recordId,
                                  term,
                                  change: "publish",
                                },
                                "Penerbitan masuk antrean.",
                              )
                            }
                          >
                            Terbitkan PDF
                          </button>
                        )}
                      </div>
                      {row.status === "finalized" && (
                        <form
                          className="flex flex-wrap items-end gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            send(
                              {
                                action: "record",
                                record: row.recordId,
                                term,
                                change: "reopen",
                                reason: new FormData(event.currentTarget).get(
                                  "reason",
                                ),
                              },
                              "Catatan dibuka kembali. Dokumen lama tetap tersimpan.",
                            );
                          }}
                        >
                          <label className="text-sm">
                            Alasan membuka kembali
                            <input
                              name="reason"
                              className={input}
                              required
                              maxLength={1500}
                            />
                          </label>
                          <button className={secondary} disabled={busy}>
                            Buka kembali
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
                <button
                  className={button}
                  disabled={busy || !term || !selected.length}
                  onClick={() =>
                    send(
                      { action: "batch", programme, term, records: selected },
                      "Penerbitan massal masuk antrean.",
                    )
                  }
                >
                  Ajukan batch ({selected.length})
                </button>
              </section>
              <section className={card}>
                <h2 className="text-lg font-semibold">
                  Antrean arsip dan email
                </h2>
                <div className="my-3 flex flex-wrap gap-2">
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                      send(
                        { action: "run", programme, retry: false },
                        "Antrean diproses. Periksa hasil per catatan.",
                      )
                    }
                  >
                    Proses antrean
                  </button>
                  <button
                    className={secondary}
                    disabled={busy}
                    onClick={() =>
                      send(
                        { action: "run", programme, retry: true },
                        "Item yang dapat diulang dijadwalkan kembali.",
                      )
                    }
                  >
                    Coba ulang yang gagal
                  </button>
                </div>
                {batches.length === 0 && <p>Belum ada batch.</p>}
                {batches.map((batch) => (
                  <details
                    key={batch.id}
                    className="mt-2 rounded-lg border p-3"
                  >
                    <summary className="cursor-pointer font-semibold">
                      Batch {new Date(batch.createdAt).toLocaleString("id-ID")}{" "}
                      · {batch.items.length} catatan
                    </summary>
                    <ul className="mt-2 space-y-2 text-sm">
                      {batch.items.map((item) => (
                        <li key={item.recordId}>
                          {item.npm} · {statusLabels[item.state]}{" "}
                          {item.number && ` · ${item.number}`}
                          {item.reason &&
                            ` · ${item.reason === "record_not_ready" ? "Catatan belum siap" : "Arsip belum berhasil"}`}
                          {item.delivery &&
                            ` · Email: ${statusLabels[item.delivery] ?? item.delivery}`}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </section>
              <section className={card}>
                <h2 className="text-lg font-semibold">Arsip dokumen</h2>
                <form
                  className="my-3 flex flex-wrap items-end gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setQuery(
                      String(
                        new FormData(event.currentTarget).get("query") ?? "",
                      ),
                    );
                  }}
                >
                  <label className="text-sm">
                    Nomor, nama, NPM, atau semester
                    <input name="query" maxLength={120} className={input} />
                  </label>
                  <button className={secondary}>Cari</button>
                </form>
                <DocumentList rows={docs} />
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
