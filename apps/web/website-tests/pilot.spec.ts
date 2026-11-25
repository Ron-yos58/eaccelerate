import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

async function login(page: Page, account: string, portal: string) {
  await page.goto("/");
  await page.getByLabel("Akun uji lokal").selectOption(account);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.getByRole("link", { name: portal, exact: true }).click();
}

async function checkAccessibility(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    result.violations.map(({ id, nodes }) => ({
      id,
      elements: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}

test("students and staff complete a pilot issue and advisor recap in the website", async ({
  browser,
  baseURL,
}) => {
  const studentContext = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
  });
  const adminContext = await browser.newContext({ baseURL });
  const advisorContext = await browser.newContext({ baseURL });
  try {
    const student = await studentContext.newPage();
    const admin = await adminContext.newPage();
    const advisor = await advisorContext.newPage();
    await student.goto("/");
    await expect(student.getByLabel("Akun uji lokal")).toBeVisible();
    await checkAccessibility(student);
    await login(student, "student-ti", "Dashboard mahasiswa");
    await student.getByLabel("Nama kegiatan").fill("Kompetisi pilot uji");
    await student
      .getByLabel("Deskripsi")
      .fill("Aktivitas fiktif untuk uji website.");
    await student.getByLabel("Tanggal kegiatan").fill("2026-11-03");
    await student.getByLabel("Peran", { exact: true }).fill("Juara");
    await student.getByLabel("Tingkat", { exact: true }).fill("Internasional");
    await student
      .getByLabel("Pilar atau kegiatan tahun pertama")
      .selectOption("competitive");
    await student.getByLabel("Kegiatan dalam katalog").selectOption({
      label: "Kompetisi-Internasional-Juara (35 EAC)",
    });
    await student
      .getByRole("button", { name: "Simpan draf", exact: true })
      .click();
    await expect(student.getByText("Draf tersimpan.")).toBeVisible();
    await student
      .getByLabel("Berkas (PDF, JPG, PNG", { exact: false })
      .setInputFiles({
        name: "sertifikat-fiktif.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-pilot"),
      });
    await student.getByRole("button", { name: "Unggah bukti" }).click();
    await expect(
      student.getByRole("link", { name: "sertifikat-fiktif.pdf" }),
    ).toBeVisible();
    await student.getByRole("button", { name: "Kirim pengajuan" }).click();
    await expect(
      student.getByText("Pengajuan terkirim.", { exact: false }),
    ).toBeVisible();
    await checkAccessibility(student);

    await login(admin, "admin-ti", "Admin Prodi");
    await admin.getByText("Kompetisi pilot uji · TEST-001 · Terkirim").click();
    await checkAccessibility(admin);
    await admin
      .getByLabel("Alasan keputusan")
      .fill("Sertifikat kompetisi fiktif sesuai katalog.");
    await admin.getByRole("button", { name: "Simpan keputusan" }).click();
    await expect(admin.getByText("Keputusan tersimpan.")).toBeVisible();
    await student.reload();
    await expect(student.getByText("35 EAC", { exact: true })).toBeVisible();

    await admin.getByRole("button", { name: "Dokumen dan antrean" }).click();
    const record = admin
      .locator("li")
      .filter({ hasText: "TEST-001 · Mahasiswa Uji TI" });
    const previewDownload = admin.waitForEvent("download");
    await record.getByRole("button", { name: "Pratinjau PDF" }).click();
    const preview = await previewDownload;
    expect(
      (
        await PDFDocument.load(await readFile(await preview.path()))
      ).getPageCount(),
    ).toBeGreaterThan(0);
    await record
      .getByRole("button", { name: "Finalisasi", exact: true })
      .click();
    await record.getByRole("button", { name: "Terbitkan PDF" }).click();
    await expect(admin.getByText("Penerbitan masuk antrean.")).toBeVisible();
    await admin
      .getByRole("button", { name: "Proses antrean", exact: true })
      .click();
    await expect(admin.getByRole("link", { name: "Unduh PDF" })).toBeVisible();

    await student.goto("/dokumen");
    const officialLink = student.getByRole("link", { name: "Unduh PDF" });
    await expect(officialLink).toBeVisible();
    const target = await officialLink.getAttribute("href");
    if (!target) throw new Error("PDF link is missing");
    const official = await student.request.get(target);
    expect(official.ok()).toBeTruthy();
    expect(official.headers()["content-disposition"]).toMatch(/^attachment/);
    expect(
      (await PDFDocument.load(await official.body())).getPageCount(),
    ).toBeGreaterThan(0);

    await login(advisor, "advisor-ti", "Dashboard Dosen Wali");
    await expect(
      advisor.getByRole("rowheader", { name: "TEST-001" }),
    ).toBeVisible();
    await expect(
      advisor.getByRole("rowheader", { name: "TEST-002" }),
    ).toHaveCount(0);
    await advisor
      .getByRole("button", { name: "Siapkan rekap semester" })
      .click();
    await expect(
      advisor.getByText("Rekap semester masuk antrean arsip."),
    ).toBeVisible();
    await admin.goto("/admin");
    await admin.getByRole("button", { name: "Dokumen dan antrean" }).click();
    await admin
      .getByRole("button", { name: "Proses antrean", exact: true })
      .click();
    await expect(
      admin.getByText("Antrean diproses.", { exact: false }),
    ).toBeVisible();
    await advisor.getByRole("button", { name: "Muat ulang" }).click();
    await expect(
      advisor.getByRole("link", { name: /Unduh EAC-/ }),
    ).toBeVisible();
  } finally {
    await Promise.all([
      studentContext.close(),
      adminContext.close(),
      advisorContext.close(),
    ]);
  }
});
