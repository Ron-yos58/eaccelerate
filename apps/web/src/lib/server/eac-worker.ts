import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type DocumentSnapshot = {
  title: string;
  name?: string;
  npm?: string;
  programme?: string;
  term?: string;
  assessment?: { total: number };
  activities?: {
    title: string;
    date: string;
    bucket: string;
    points: number;
  }[];
  students?: {
    npm: string;
    name: string;
    programme: string;
    total: number;
    status: string;
  }[];
};

type WorkItem = {
  id: string;
  document_id: string | null;
  event_key: string;
  event_type: "archive" | "mail";
  lease_id: string;
  snapshot: DocumentSnapshot | null;
  number: string | null;
  recipient: string | null;
  payload: { notice?: string };
};

export interface EacWorker {
  claim(programme: string | null): Promise<WorkItem | null>;
  finish(item: WorkItem, error: string | null): Promise<boolean>;
  archive(key: string, pdf: Uint8Array): Promise<void>;
  mail(
    key: string,
    message: { to: string; subject: string; text: string },
  ): Promise<void>;
}

function clean(value: unknown) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, " ");
}

export async function renderEacPdf(
  snapshot: DocumentSnapshot,
  number?: string | null,
) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(clean(snapshot.title));
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 786;

  function line(value: unknown, size = 11, heading = false) {
    const font = heading ? bold : normal;
    let text = "";
    const tokens = clean(value).split(/\s+/).filter(Boolean);
    function draw() {
      if (y < 55) {
        page = pdf.addPage([595, 842]);
        y = 786;
      }
      page.drawText(text, {
        x: 54,
        y,
        size,
        font,
        color: rgb(0.08, 0.17, 0.2),
      });
      y -= size + 6;
    }
    for (const word of tokens.flatMap(
      (token) => token.match(/.{1,32}/g) ?? [],
    )) {
      const next = text ? `${text} ${word}` : word;
      if (text && font.widthOfTextAtSize(next, size) > 487) {
        draw();
        text = word;
      } else text = next;
    }
    if (text) draw();
  }

  line("FTR UNPAR / EACcelerate", 11, true);
  y -= 12;
  line(snapshot.title, 19, true);
  line(number ?? "PRATINJAU - TANPA NOMOR TERBIT", 10);
  y -= 10;
  if (snapshot.name) line(snapshot.name, 13, true);
  if (snapshot.npm) line(`NPM: ${snapshot.npm}`);
  if (snapshot.programme) line(`Program studi: ${snapshot.programme}`);
  if (snapshot.term) line(`Semester: ${snapshot.term}`);
  if (snapshot.assessment)
    line(`Total EAC: ${snapshot.assessment.total}`, 13, true);
  y -= 10;
  for (const item of snapshot.activities ?? []) {
    line(`${item.title} | ${item.date} | ${item.bucket} | ${item.points} EAC`);
  }
  for (const item of snapshot.students ?? []) {
    line(
      `${item.npm} | ${item.name} | ${item.programme} | ${item.total} EAC | ${item.status}`,
    );
  }
  return pdf.save();
}

export async function processEacWork(
  worker: EacWorker,
  programme: string | null,
  limit = 3,
) {
  let succeeded = 0;
  let failed = 0;
  for (let index = 0; index < limit; index++) {
    const item = await worker.claim(programme);
    if (!item) break;
    let error: string | null = null;
    try {
      if (item.event_type === "archive") {
        if (!item.document_id || !item.snapshot)
          throw new Error("Missing document snapshot");
        await worker.archive(
          `${item.document_id}.pdf`,
          await renderEacPdf(item.snapshot, item.number),
        );
      } else {
        if (!item.recipient) throw new Error("Missing email recipient");
        const subject = item.number
          ? "Dokumen EAC siap diunduh"
          : item.payload.notice === "review"
            ? "Pengajuan EAC menunggu peninjauan"
            : item.payload.notice === "archive_failed"
              ? "Penerbitan dokumen EAC perlu tindakan"
              : "Status pengajuan EAC diperbarui";
        await worker.mail(item.event_key, {
          to: item.recipient,
          subject,
          text: "Buka EACcelerate untuk melihat informasi yang tersedia untuk akun Anda.",
        });
      }
    } catch {
      error =
        item.event_type === "archive" ? "archive_failed" : "delivery_failed";
    }
    if (await worker.finish(item, error)) {
      if (error) failed++;
      else succeeded++;
    }
  }
  return { succeeded, failed };
}
