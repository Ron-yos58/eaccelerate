"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  creditBuckets,
  type CreditBucket,
  type evaluateEligibility,
} from "@/lib/eac/eligibility";
import type {
  StudentPortal,
  Submission,
  SubmissionStatus,
} from "@/lib/eac/student";

type Dashboard = StudentPortal & {
  progress: ReturnType<typeof evaluateEligibility>;
};

const bucketLabels: Record<CreditBucket, string> = {
  siap: "SIAP",
  fye: "FYE",
  intellectual: "Intelektual",
  leadership: "Kepemimpinan",
  social: "Sosial",
  competitive: "Kompetitif",
};
const statusLabels: Record<SubmissionStatus, string> = {
  draft: "Draf",
  submitted: "Terkirim",
  revision_requested: "Perlu revisi",
  approved: "Disetujui",
  rejected: "Ditolak",
  locked: "Terkunci",
};
const errorMessages: Record<string, string> = {
  authentication_required: "Masuk sebagai mahasiswa untuk membuka dashboard.",
  not_found: "Data mahasiswa atau pengajuan tidak tersedia untuk akun ini.",
  invalid_request: "Periksa isian kegiatan dan coba lagi.",
  term_required: "Pilih semester terlebih dahulu.",
  activity_incomplete:
    "Lengkapi tanggal, nama, deskripsi, peran, tingkat, dan pilar kegiatan.",
  catalogue_selection_required:
    "Pilih kegiatan katalog yang sesuai dengan pilar, atau tandai kegiatan di luar katalog.",
  evidence_required: "Unggah bukti kegiatan sebelum mengirim pengajuan.",
  external_evidence_required:
    "Kegiatan eksternal memerlukan sertifikat dan dokumentasi pendukung.",
  invalid_evidence:
    "Pilih jenis bukti dan unggah PDF, JPG, atau PNG yang valid.",
  payload_too_large: "Ukuran bukti maksimal 3 MiB per berkas.",
  evidence_limit: "Maksimal enam bukti aktif per pengajuan.",
  evidence_missing: "Bukti belum tersimpan. Unggah kembali.",
  submission_locked: "Pengajuan tidak dapat diubah dalam status ini.",
  record_finalized: "Catatan EAC sudah difinalisasi.",
  term_inactive: "Semester sudah tidak aktif.",
  storage_unavailable: "Penyimpanan bukti belum tersedia. Hubungi Admin Prodi.",
};

const card = "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const primary =
  "rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";
const secondary =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-50";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "workflow_unavailable");
  return data as T;
}

function describeError(error: unknown) {
  const key = error instanceof Error ? error.message : "";
  return Object.hasOwn(errorMessages, key)
    ? errorMessages[key]
    : "Data tidak dapat diproses. Coba lagi.";
}

function Progress({ progress }: { progress: Dashboard["progress"] }) {
  const status =
    progress.status === "eligible"
      ? "Memenuhi syarat"
      : progress.status === "pending_policy"
        ? "Menunggu konfirmasi kebijakan"
        : "Belum memenuhi syarat";
  return (
    <section className={card} aria-labelledby="progress-title">
      <h2 id="progress-title" className="text-lg font-semibold">
        Progres EAC
      </h2>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-3xl font-semibold text-teal-900">
          {progress.approvedTotal} EAC
        </p>
        <p className="text-sm">
          {status}
          {progress.totalShortfall !== null &&
            ` · Kekurangan total ${progress.totalShortfall} EAC`}
        </p>
      </div>
      {progress.pendingReason && (
        <p className="mt-2 text-sm text-slate-700">{progress.pendingReason}</p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {creditBuckets.map((bucket) => (
          <div key={bucket} className="rounded-lg bg-slate-50 p-3">
            <dt className="text-sm font-medium text-slate-700">
              {bucketLabels[bucket]}
            </dt>
            <dd className="font-semibold">
              {progress.approvedByBucket[bucket]}
            </dd>
            {progress.minimumShortfalls[bucket] !== undefined && (
              <dd className="text-xs text-slate-600">
                Kurang {progress.minimumShortfalls[bucket]} EAC
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}

type EditorProps = {
  item: Submission | null;
  portal: Dashboard;
  busy: boolean;
  save: (data: FormData, submit: boolean) => void;
};

function ActivityDetails({
  item,
  catalogue,
}: {
  item: Submission;
  catalogue: StudentPortal["catalogue"];
}) {
  const details = [
    ["Semester", item.term_code],
    ["Tanggal", item.activity_date],
    ["Peran", item.activity_role],
    ["Tingkat", item.activity_level],
    ["Durasi", item.duration],
    ["Hasil", item.result],
    ["Pilar", item.bucket && bucketLabels[item.bucket]],
    [
      "Katalog",
      item.outside_catalogue
        ? "Di luar katalog"
        : catalogue.find(({ id }) => id === item.catalogue_entry_id)?.title,
    ],
  ];
  return (
    <div className="mt-4 space-y-4 text-sm">
      {item.description && (
        <p className="whitespace-pre-wrap">{item.description}</p>
      )}
      <dl className="grid gap-3 sm:grid-cols-2">
        {details
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-slate-600">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

function ActivityEditor({ item, portal, busy, save }: EditorProps) {
  const [bucket, chooseBucket] = useState(item?.bucket ?? "");
  const [catalogueId, chooseCatalogue] = useState(
    item?.catalogue_entry_id ?? "",
  );
  const [outside, setOutside] = useState(item?.outside_catalogue ?? false);
  const selected = portal.catalogue.find(({ id }) => id === catalogueId);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submit =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "submit";
    save(new FormData(event.currentTarget), submit);
  };
  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-4">
      {item ? (
        <p className="text-sm text-slate-600">Semester {item.term_code}</p>
      ) : (
        <label className="text-sm font-medium">
          Semester aktif
          <select name="termId" className={input} required>
            {portal.terms.map(({ id, code }) => (
              <option key={id} value={id}>
                {code}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="text-sm font-medium">
        Nama kegiatan
        <input
          name="title"
          className={input}
          maxLength={150}
          defaultValue={item?.title}
        />
      </label>
      <label className="text-sm font-medium">
        Deskripsi
        <textarea
          name="description"
          className={input}
          rows={3}
          maxLength={2000}
          defaultValue={item?.description}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Tanggal kegiatan
          <input
            type="date"
            name="activityDate"
            className={input}
            defaultValue={item?.activity_date ?? ""}
          />
        </label>
        <label className="text-sm font-medium">
          Peran
          <input
            name="activityRole"
            className={input}
            maxLength={100}
            defaultValue={item?.activity_role}
          />
        </label>
        <label className="text-sm font-medium">
          Tingkat
          <input
            name="activityLevel"
            className={input}
            maxLength={100}
            defaultValue={item?.activity_level}
          />
        </label>
        <label className="text-sm font-medium">
          Durasi (jika berlaku)
          <input
            name="duration"
            className={input}
            maxLength={100}
            defaultValue={item?.duration}
          />
        </label>
      </div>
      <label className="text-sm font-medium">
        Hasil atau prestasi (jika berlaku)
        <input
          name="result"
          className={input}
          maxLength={150}
          defaultValue={item?.result}
        />
      </label>
      <label className="text-sm font-medium">
        Pilar atau kegiatan tahun pertama
        <select
          name="bucket"
          className={input}
          value={bucket}
          onChange={(e) => {
            chooseBucket(e.target.value);
            chooseCatalogue("");
          }}
        >
          <option value="">Pilih pilar</option>
          {creditBuckets.map((key) => (
            <option key={key} value={key}>
              {bucketLabels[key]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        Kegiatan dalam katalog
        <select
          name="catalogueEntryId"
          className={input}
          disabled={!bucket || outside}
          value={catalogueId}
          onChange={(e) => chooseCatalogue(e.target.value)}
        >
          <option value="">Pilih kegiatan</option>
          {portal.catalogue
            .filter((entry) => entry.bucket === bucket)
            .map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title} ({entry.points} EAC)
              </option>
            ))}
        </select>
      </label>
      {selected?.reviewNote && (
        <p className="text-sm text-slate-600">{selected.reviewNote}</p>
      )}
      <fieldset className="grid gap-2 rounded-xl border border-slate-200 p-3 text-sm">
        <legend className="px-1 font-semibold">
          Keterangan untuk peninjauan
        </legend>
        <label>
          <input
            type="checkbox"
            name="outsideCatalogue"
            checked={outside}
            onChange={(e) => {
              setOutside(e.target.checked);
              chooseCatalogue("");
            }}
          />{" "}
          Kegiatan di luar katalog
        </label>
        <label>
          <input
            type="checkbox"
            name="externalOrganiser"
            defaultChecked={item?.external_organiser}
          />{" "}
          Penyelenggara di luar naungan UNPAR
        </label>
        <label>
          <input
            type="checkbox"
            name="courseRelated"
            defaultChecked={item?.course_related}
          />{" "}
          Terkait mata kuliah
        </label>
        <label>
          <input
            type="checkbox"
            name="mbkmRelated"
            defaultChecked={item?.mbkm_related}
          />{" "}
          Terkait MBKM atau MBKM Berdampak
        </label>
        <label>
          <input
            type="checkbox"
            name="multiPillar"
            defaultChecked={item?.multi_pillar}
          />{" "}
          Relevan dengan lebih dari satu pilar
        </label>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          value="save"
          disabled={busy}
          className={item ? secondary : primary}
        >
          Simpan draf
        </button>
        {item && (
          <button
            type="submit"
            value="submit"
            disabled={busy}
            className={primary}
          >
            {item.status === "revision_requested"
              ? "Kirim ulang"
              : "Kirim pengajuan"}
          </button>
        )}
      </div>
    </form>
  );
}

const workflowUrl = "/api/student/submissions";
function command(body: Record<string, unknown>) {
  return api<{ id: string }>(workflowUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function StudentDashboard() {
  const [portal, setPortal] = useState<Dashboard>();
  const [selected, setSelected] = useState<string | "new">("new");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    api<Dashboard>("/api/student", { signal: abort.signal })
      .then((data) => {
        setPortal(data);
        setSelected(data.submissions[0]?.id ?? "new");
      })
      .catch((failure) => {
        if (!abort.signal.aborted) setError(describeError(failure));
      });
    return () => abort.abort();
  }, []);

  async function update(run: () => Promise<string>) {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      setFeedback(await run());
    } catch (failure) {
      setError(describeError(failure));
    } finally {
      try {
        setPortal(await api<Dashboard>("/api/student"));
      } catch (failure) {
        setError(describeError(failure));
      }
      setBusy(false);
    }
  }

  if (!portal) {
    return error ? (
      <p role="alert" className="mt-5">
        {error}{" "}
        <Link href="/" className="text-teal-800 underline">
          Kembali ke halaman masuk
        </Link>
      </p>
    ) : (
      <p role="status" className="mt-5">
        Memuat catatan EAC…
      </p>
    );
  }
  const item = portal.submissions.find(({ id }) => id === selected) ?? null;
  const available = portal.profile.recordStatus !== "finalized";
  const editable =
    available &&
    (item
      ? item.term_active &&
        (item.status === "draft" || item.status === "revision_requested")
      : portal.terms.length > 0);

  function save(form: FormData, submit: boolean) {
    const text = (name: string) => String(form.get(name) ?? "");
    void update(async () => {
      const { id } = await command({
        action: "save",
        id: item?.id ?? null,
        draft: {
          termId: text("termId") || undefined,
          title: text("title"),
          description: text("description"),
          activityDate: text("activityDate") || null,
          activityRole: text("activityRole"),
          activityLevel: text("activityLevel"),
          duration: text("duration"),
          result: text("result"),
          bucket: text("bucket") || null,
          catalogueEntryId: text("catalogueEntryId") || null,
          outsideCatalogue: form.has("outsideCatalogue"),
          externalOrganiser: form.has("externalOrganiser"),
          courseRelated: form.has("courseRelated"),
          mbkmRelated: form.has("mbkmRelated"),
          multiPillar: form.has("multiPillar"),
        },
      });
      setSelected(id);
      if (submit) await command({ action: "submit", id });
      return submit
        ? "Pengajuan terkirim. Pantau status peninjauan di sini."
        : "Draf tersimpan.";
    });
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    void update(async () => {
      await api(`${workflowUrl}/${item.id}/evidence`, {
        method: "POST",
        body: data,
      });
      form.reset();
      return "Bukti berhasil ditambahkan.";
    });
  }

  return (
    <div className="mt-4 space-y-5">
      <p className="text-sm text-slate-700">
        {portal.profile.name} · {portal.profile.npm} ·{" "}
        {portal.profile.programme} · Angkatan {portal.profile.cohort}
      </p>
      <Progress progress={portal.progress} />
      <div className="grid items-start gap-5 md:grid-cols-[17rem_minmax(0,1fr)]">
        <section className={card} aria-labelledby="submissions-title">
          <h2 id="submissions-title" className="text-lg font-semibold">
            Pengajuan
          </h2>
          <button
            className={`${primary} mt-3`}
            disabled={busy || !available || portal.terms.length === 0}
            onClick={() => {
              setSelected("new");
              setError("");
              setFeedback("");
            }}
          >
            Draf baru
          </button>
          {portal.submissions.length === 0 && (
            <p className="mt-3 text-sm text-slate-600">Belum ada pengajuan.</p>
          )}
          <ul className="mt-3 space-y-2">
            {portal.submissions.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={selected === entry.id}
                  className={`w-full rounded-lg border p-3 text-left text-sm ${selected === entry.id ? "border-teal-700 bg-teal-50" : "border-slate-200"}`}
                  onClick={() => {
                    setSelected(entry.id);
                    setError("");
                    setFeedback("");
                  }}
                >
                  <span className="block font-medium">
                    {entry.title || "Draf tanpa judul"}
                  </span>
                  {statusLabels[entry.status]} · {entry.term_code}
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className={card} aria-labelledby="activity-title">
          <h2 id="activity-title" className="text-lg font-semibold">
            {item?.title || (item ? "Draf tanpa judul" : "Kegiatan baru")}
          </h2>
          {item && (
            <p className="mt-1 text-sm text-slate-600">
              {statusLabels[item.status]}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
          {feedback && (
            <p
              role="status"
              className="mt-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-950"
            >
              {feedback}
            </p>
          )}
          {editable ? (
            <ActivityEditor
              key={item?.id ?? "new"}
              item={item}
              portal={portal}
              busy={busy}
              save={save}
            />
          ) : item ? (
            <ActivityDetails item={item} catalogue={portal.catalogue} />
          ) : (
            <p className="mt-4 text-sm">
              {available
                ? "Belum ada semester aktif."
                : "Catatan EAC sudah difinalisasi."}
            </p>
          )}
          {item && (
            <>
              <h3 className="mt-7 font-semibold">Bukti kegiatan</h3>
              {portal.policy?.evidenceGuidance && (
                <p className="mt-2 text-sm text-slate-600">
                  {portal.policy.evidenceGuidance}
                </p>
              )}
              <ul className="mt-3 space-y-2 text-sm">
                {item.evidence.map((evidence) => (
                  <li
                    key={evidence.id}
                    className="flex flex-wrap items-center gap-3"
                  >
                    <a
                      className="text-teal-800 underline"
                      href={`${workflowUrl}/${item.id}/evidence?evidenceId=${evidence.id}`}
                    >
                      {evidence.filename}
                    </a>
                    <span>
                      {evidence.kind === "certificate"
                        ? "Sertifikat"
                        : "Dokumentasi pendukung"}
                    </span>
                    {editable && (
                      <button
                        type="button"
                        disabled={busy}
                        className="text-red-800 underline"
                        onClick={() =>
                          void update(async () => {
                            await command({
                              action: "remove",
                              id: item.id,
                              evidenceId: evidence.id,
                            });
                            return "Bukti dilepas dari pengajuan ini.";
                          })
                        }
                      >
                        Lepas
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {editable && (
                <form
                  onSubmit={upload}
                  className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"
                >
                  <label className="text-sm font-medium">
                    Jenis bukti
                    <select name="kind" className={input}>
                      <option value="certificate">Sertifikat</option>
                      <option value="supporting">Dokumentasi pendukung</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Berkas (PDF, JPG, PNG · maks. 3 MiB)
                    <input
                      type="file"
                      name="file"
                      accept="application/pdf,image/jpeg,image/png"
                      className={input}
                      required
                    />
                  </label>
                  <button className={secondary} disabled={busy}>
                    Unggah bukti
                  </button>
                </form>
              )}
              <h3 className="mt-7 font-semibold">Riwayat pengajuan</h3>
              {item.history.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  Belum pernah dikirim.
                </p>
              ) : (
                <ol className="mt-3 space-y-3 border-l border-slate-200 pl-4 text-sm">
                  {item.history.map((event) => (
                    <li key={event.id}>
                      <p className="font-medium">
                        {statusLabels[event.status]} ·{" "}
                        {new Intl.DateTimeFormat("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Jakarta",
                        }).format(new Date(event.occurred_at))}
                      </p>
                      {event.note && (
                        <p className="text-slate-700">{event.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
