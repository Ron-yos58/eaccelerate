/**
 * SISTEM MANAJEMEN POIN EAC - VERSI FINAL 2026 (UPDATED: SUPER FIX Q)
 * Struktur Kolom Dashboard: A-P (Data Eksisting), Q (Email Admin Prodi)
 * Lokasi Data: Mulai Baris 4
 */

// ==========================================
// 1. KONFIGURASI UTAMA
// ==========================================
const ID_MASTER_STUDENT  = '1eGpPt10g3rV5aDCQlXqWCy7jaUTaCzuqe-AnCAK0xVQ'; 
const ID_FOLDER_UTAMA    = '1YWo-chBCSBck71l4UeIiBHZpBTRWTmfS';            
const ID_DOC_TEMPLATE    = '1j6_aw8oBq5nnmZJMD2TqdrilZDP531_HQqloMPwk6sA'; 
const ID_FOLDER_PDF_UTAMA = '13WaB99D51D0l9LL_LWOUss_JFmRgEHbB';
const ID_DB_NOMOR        = '1FB3lRUbl1VI5peuSzy9hWtQ30BeFw5KA32mstLcDn9A'; 
const LINK_PETUNJUK_EAC   = 'https://drive.google.com/drive/folders/1ePeAyYChcoJGudzeJVypFWy_bQKsdllW?usp=drive_link'; 
const LINK_LINKTREE_ENGAGE = 'https://linktr.ee/engage.ftr';
const ID_DOC_TEMPLATE_WALI = '19RviBKVGvO83FETWxZHzsp1pNZvoVW-GCcTwWxw16iI'; 
const ID_FOLDER_WALI_ROOT   = '1vimg5Yw9FGQwNc38IhIyGQg1mL8PJ_cZ';     

// ==========================================
// 2. MENU TOOLBAR
// ==========================================
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  
  ui.createMenu('🚀 Sistem Poin')
      .addItem('📂 1. Generate Sheets Mahasiswa (Tab Aktif)', 'mulaiProsesGenerate')
      .addSeparator()
      .addItem('🔄 2. Update Monitoring Data (Tarik Poin)', 'monitoringPoinMahasiswa')
      .addItem('🔒 3. Kunci File Mahasiswa (Sudah Final)', 'kunciFileMahasiswaMassal')
      .addSeparator()
      .addItem('🔍 4. Cek Layout PDF (Tanpa Kirim)', 'testGeneratePDF')
      .addItem('📧 5. Kirim PDF ke 1 Mahasiswa (Pilihan)', 'kirimPDFSatuBaris')
      .addItem('⚠️ 6. KIRIM PDF MASSAL (Tab Aktif)', 'kirimResumePDFMassal')
      .addSeparator()
      .addItem('📧 7. Kirim Rekap PDF ke Dosen Wali', 'kirimLaporanPDFDosenWali')
      .addSeparator()
      .addItem('🔑 8. Fix Akses Admin Prodi (Kolom Q)', 'superFixAksesAdminProdi') // FUNGSI BARU
      .addItem('🛠️ 9. Update Formula B21/22 + CF B16-18 Massal', 'updateDashboardMassal')
      .addToUi();
      
}

// ==========================================
// 3. FUNGSI BARU: SUPER FIX AKSES (KOLOM Q)
// ==========================================
/**
 * FUNGSI SUPER FIX (SILENT MODE): Tanpa Notifikasi Email
 * Menggunakan Drive API untuk menambah Editor secara diam-diam.
 */
function superFixAksesAdminProdi() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow < 4) {
    SpreadsheetApp.getUi().alert("Data tidak ditemukan di baris 4 ke bawah.");
    return;
  }

  const data = sheet.getRange(4, 1, lastRow - 3, 17).getValues();
  const ui = SpreadsheetApp.getUi();
  let berhasil = 0;
  let gagal = 0;

  data.forEach((row, index) => {
    const emailAdmin = row[16]; // Kolom Q
    const urlStudent = row[9];  // Kolom J

    if (emailAdmin && urlStudent && urlStudent.includes("docs.google.com")) {
      try {
        const fileId = urlStudent.split("/d/")[1].split("/")[0];

        // --- PERUBAHAN DI SINI: MENGGUNAKAN DRIVE API (SILENT) ---
        // Menambahkan editor tanpa mengirim email notifikasi
        Drive.Permissions.insert(
          {
            'role': 'writer',
            'type': 'user',
            'value': emailAdmin
          },
          fileId,
          {
            'sendNotificationEmails': false // <--- Ini kuncinya
          }
        );

        // Bagian proteksi tetap sama
        const studentSS = SpreadsheetApp.openByUrl(urlStudent);
        const allSheets = studentSS.getSheets();

        allSheets.forEach(s => {
          const sheetProtections = s.getProtections(SpreadsheetApp.ProtectionType.SHEET);
          sheetProtections.forEach(p => p.addEditor(emailAdmin));

          const rangeProtections = s.getProtections(SpreadsheetApp.ProtectionType.RANGE);
          rangeProtections.forEach(rp => rp.addEditor(emailAdmin));
        });

        berhasil++;
      } catch (e) {
        gagal++;
        console.log("Error baris " + (index+4) + ": " + e.message);
      }
    }
  });

  ui.alert(`✅ Selesai (Silent Mode)!\n\nBerhasil memperbarui: ${berhasil} file.\nGagal: ${gagal} file.\n\nAdmin Prodi kini sudah punya akses tanpa kebanjiran email.`);
}

// ==========================================
// 4. FUNGSI EKSISTING (TIDAK BERUBAH)
// ==========================================

function mulaiProsesGenerate() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet(); 
  const lastRow = sheet.getLastRow();
  if (lastRow < 4) return;
  
  const data = sheet.getRange(4, 1, lastRow - 3, 9).getValues(); 
  const ui = SpreadsheetApp.getUi();
  
  const templateFile = DriveApp.getFileById(ID_MASTER_STUDENT);
  const rootFolder = DriveApp.getFolderById(ID_FOLDER_UTAMA);
  
  const konfirmasi = ui.alert('Konfirmasi', `Mulai generate spreadsheet mahasiswa di tab [${sheet.getName()}]?`, ui.ButtonSet.YES_NO);
  if (konfirmasi != ui.Button.YES) return;

  for (let i = 0; i < data.length; i++) {
    let angkatan = data[i][1]; 
    let prodi    = data[i][2]; 
    let npm      = data[i][3]; 
    let emailMhs = data[i][4]; 
    let nama     = data[i][5]; 
    let status   = data[i][8]; 

    if (npm && (status === "" || status === "Belum Ada")) {
      try {
        let folderTujuan = dapatkanFolderTujuan(rootFolder, prodi, angkatan);
        let namaFileBaru = `${nama}_${npm}`; 
        let fileBaru = templateFile.makeCopy(namaFileBaru, folderTujuan);
        
        let ssBaru = SpreadsheetApp.openById(fileBaru.getId());
        let sheetDashMhs = ssBaru.getSheetByName("Dashboard");
        if (sheetDashMhs) {
          sheetDashMhs.getRange("B2:B6").setValues([[nama],[npm],[prodi],[angkatan],[emailMhs]]);
        }

        fileBaru.addEditor(emailMhs);
        let urlFile = fileBaru.getUrl();
        kirimEmailNotif(emailMhs, nama, npm, urlFile);

        sheet.getRange(i + 4, 9).setValue("Terkirim"); 
        sheet.getRange(i + 4, 10).setValue(urlFile);   
        SpreadsheetApp.flush();
      } catch (e) {
        sheet.getRange(i + 4, 9).setValue("Error: " + e.message);
      }
    }
  }
  ui.alert("Generate Selesai!");
}

function monitoringPoinMahasiswa() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet(); 
  const lastRow = sheet.getLastRow();
  if (lastRow < 4) return;

  const data = sheet.getRange(4, 1, lastRow - 3, 10).getValues(); 
  const rangeJ = sheet.getRange(4, 10, lastRow - 3, 1);
  const richTextLinks = rangeJ.getRichTextValues();

  for (let i = 0; i < data.length; i++) {
    let url = richTextLinks[i][0].getLinkUrl() || data[i][9];
    
    if (url && url.includes("spreadsheets")) {
      try {
        let studentDash = SpreadsheetApp.openByUrl(url).getSheetByName("Dashboard");
        if (studentDash) {
          let totalPoin   = studentDash.getRange("B14").getValue();  
          let statusLulus = studentDash.getRange("B22").getValue(); 
          let pending     = studentDash.getRange("B20").getValue(); 
          let statusFinal = studentDash.getRange("B23").getValue(); 
          
          sheet.getRange(i + 4, 11).setValue(totalPoin);    
          sheet.getRange(i + 4, 12).setValue(statusLulus);  
          sheet.getRange(i + 4, 13).setValue(new Date());   
          
          let cellN = sheet.getRange(i + 4, 14);
          cellN.setValue(pending > 0 ? `⚠️ ${pending} Pending` : "✅ Clean")
               .setBackground(pending > 0 ? "#FFF2CC" : "#E6F4EA");

          sheet.getRange(i + 4, 15).setValue(statusFinal)   
               .setBackground(statusFinal === "Sudah Final" ? "#D9EAD3" : null);
        }
      } catch (e) {
        sheet.getRange(i + 4, 13).setValue("Error Akses");
      }
    }
  }
  SpreadsheetApp.getUi().alert("Update Monitoring Selesai!");
}

function engineProsesPDF(isTest) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const range = sheet.getActiveRange();
  const rowIndex = range.getRow();
  
  if (rowIndex < 4) throw "Silakan pilih baris mahasiswa (baris 4 ke bawah).";

  const rowData = sheet.getRange(rowIndex, 1, 1, 16).getValues()[0];
  let angkatan = rowData[1];  
  let prodi    = rowData[2];  
  let npm      = rowData[3];  
  let emailMhs = rowData[4];  
  let nama     = rowData[5];  
  let urlFile  = rowData[9];  
  
  const rootArsip = DriveApp.getFolderById(ID_FOLDER_PDF_UTAMA);
  const folderTujuanPDF = dapatkanFolderTujuan(rootArsip, prodi, angkatan);

  const tahun = new Date().getFullYear();
  let inisial = (prodi === "Teknik Industri") ? "TI" : (prodi === "Teknik Kimia") ? "TK" : (prodi === "Teknik Mekatronika") ? "TM" : "FT";
  let angkaUrut = isTest ? 0 : ambilNomorSuratBaru(prodi);
  let noSurat = `FTR/ENGAGE/${inisial}/${tahun}/${angkaUrut.toString().padStart(3, '0')}`;
  
  const bulanIndo = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  let tglFormat = `${new Date().getDate()} ${bulanIndo[new Date().getMonth()]} ${new Date().getFullYear()}`;

  let studentFile = SpreadsheetApp.openByUrl(urlFile);
  let studentDash = studentFile.getSheetByName("Dashboard");
  let dataDash = studentDash.getRange("B10:B14").getValues(); 

  let tempDoc = DriveApp.getFileById(ID_DOC_TEMPLATE).makeCopy(`Resume_${npm}_${nama}`, folderTujuanPDF);
  let doc = DocumentApp.openById(tempDoc.getId());
  let body = doc.getBody();

  body.replaceText('{{NoSurat}}', noSurat);
  body.replaceText('{{Nama}}', nama);
  body.replaceText('{{NPM}}', npm);
  body.replaceText('{{Prodi}}', prodi);
  body.replaceText('{{Program Studi}}', prodi);
  body.replaceText('<<Tanggal Ditetapkan>>', tglFormat);
  body.replaceText('<<eac intelektual>>', dataDash[0][0]);
  body.replaceText('<<eac kepemimpinan>>', dataDash[1][0]);
  body.replaceText('<<eac sosial>>', dataDash[2][0]);
  body.replaceText('<<eac prestasi>>', dataDash[3][0]);
  body.replaceText('<<eac total>>', dataDash[4][0]);

  body.appendPageBreak(); 
  body.appendParagraph("LAMPIRAN: RINCIAN KEGIATAN ENGAGE").setHeading(DocumentApp.ParagraphHeading.HEADING1).setAlignment(DocumentApp.HorizontalAlignment.CENTER);

  const daftarPilar = ["Intelektual", "Kepemimpinan", "Sosial", "Prestasi"];
  daftarPilar.forEach((pName) => {
    let sPilar = studentFile.getSheetByName(pName);
    if (sPilar) {
      body.appendParagraph("\n" + pName.toUpperCase()).setHeading(DocumentApp.ParagraphHeading.HEADING2).setBold(true);
      let table = body.appendTable();
      let headerRow = table.appendTableRow();
      ["No", "Jenis Kegiatan", "Waktu", "Uraian", "EAC"].forEach(h => {
        headerRow.appendTableCell(h).setBackgroundColor("#f3f3f3").getChild(0).asParagraph().setBold(true);
      });

      let lastRow = sPilar.getLastRow();
      if (lastRow >= 4) {
        let pData = sPilar.getRange(4, 1, lastRow - 3, 7).getValues(); 
        let noUrut = 1;
        pData.forEach(row => {
          if (row[1] !== "" && row[6].toString().trim() === "Valid") {
            let tr = table.appendTableRow();
            tr.appendTableCell(noUrut.toString());
            tr.appendTableCell(row[1].toString());
            tr.appendTableCell(row[2] instanceof Date ? Utilities.formatDate(row[2], Session.getScriptTimeZone(), "dd MMM yyyy") : row[2].toString());
            tr.appendTableCell(row[3].toString());
            tr.appendTableCell(row[5].toString());
            noUrut++;
          }
        });
      }
    }
  });

  doc.saveAndClose();
  let pdfBlob = tempDoc.getAs('application/pdf');
  pdfBlob.setName(`Resume_EAC_${npm}_${nama}.pdf`);
  let finalPDF = folderTujuanPDF.createFile(pdfBlob);
  tempDoc.setTrashed(true);

  if (!isTest) {
    MailApp.sendEmail(emailMhs, `[FINAL] Surat Keterangan EAC - ${nama}`, `Terlampir Surat Keterangan EAC Anda.\nNomor: ${noSurat}`, { attachments: [pdfBlob] });
  }

  sheet.getRange(rowIndex, 16).setFormula(`=HYPERLINK("${finalPDF.getUrl()}", "${noSurat}")`);
  return noSurat;
}

function testGeneratePDF() { try { engineProsesPDF(true); SpreadsheetApp.getUi().alert("✅ Berhasil (Test)"); } catch(e) { SpreadsheetApp.getUi().alert("Error: " + e); } }
function kirimPDFSatuBaris() { try { engineProsesPDF(false); SpreadsheetApp.getUi().alert("✅ Berhasil!"); } catch(e) { SpreadsheetApp.getUi().alert("Error: " + e); } }

function kirimResumePDFMassal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const data = sheet.getRange(4, 1, sheet.getLastRow() - 3, 16).getValues();
  const ui = SpreadsheetApp.getUi();
  const konf = ui.alert("Kirim Massal", "Proses semua yang 'Sudah Final'?", ui.ButtonSet.YES_NO);
  if (konf !== ui.Button.YES) return;

  let sukses = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i][14] === "Sudah Final" && !data[i][15]) {
      try {
        sheet.getRange(i + 4, 1).activate();
        engineProsesPDF(false);
        sukses++;
        Utilities.sleep(500);
      } catch (e) { console.log("Gagal baris " + (i+4)); }
    }
  }
  ui.alert(`Selesai! Berhasil: ${sukses}`);
}

function ambilNomorSuratBaru(prodiNama) {
  const dbFile = SpreadsheetApp.openById(ID_DB_NOMOR);
  const dbSheet = dbFile.getSheets()[0];
  const data = dbSheet.getDataRange().getValues();
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); 
    let rowIndex = -1;
    for (let i = 0; i < data.length; i++) {
      if (data[i][0].toString().trim() === prodiNama.trim()) { rowIndex = i + 1; break; }
    }
    let nomorBaru = (dbSheet.getRange(rowIndex, 2).getValue() || 0) + 1;
    dbSheet.getRange(rowIndex, 2).setValue(nomorBaru); 
    return nomorBaru;
  } finally { lock.releaseLock(); }
}

function dapatkanFolderTujuan(root, prodi, angkatan) {
  let fProdi = root.getFoldersByName(prodi).hasNext() ? root.getFoldersByName(prodi).next() : root.createFolder(prodi);
  let fAngk = fProdi.getFoldersByName(angkatan.toString()).hasNext() ? fProdi.getFoldersByName(angkatan.toString()).next() : fProdi.createFolder(angkatan.toString());
  return fAngk;
}

function kirimEmailNotif(emailMhs, nama, npm, urlFile) {
  let subyek = `[PENTING] Link GSheets Pribadi EAC - ${nama}`;
  let isi = `Halo ${nama},\n\nLink GSheets EAC Anda: ${urlFile}\n\nSalam,\nTim ENGAGE`;
  MailApp.sendEmail(emailMhs, subyek, isi);
}

function kunciFileMahasiswaMassal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const data = sheet.getRange(4, 1, sheet.getLastRow() - 3, 16).getValues();
  let sukses = 0;
  const daftarPilar = ["Intelektual", "Kepemimpinan", "Sosial", "Prestasi"];

  for (let i = 0; i < data.length; i++) {
    if (data[i][14] === "Sudah Final" && data[i][9]) {
      try {
        let mhsFile = SpreadsheetApp.openByUrl(data[i][9]);
        mhsFile.getSheets().forEach(s => {
          let rangeToLock = daftarPilar.includes(s.getName()) ? s.getRange("A:E") : (s.getName() === "Dashboard" ? s.getRange("B2:B6") : null);
          if (rangeToLock) {
            let p = rangeToLock.protect().setDescription("Locked by Admin");
            p.removeEditors(p.getEditors());
            if (p.canDomainEdit()) p.setDomainEdit(false);
          }
        });
        sukses++;
      } catch (e) { console.log("Gagal kunci baris " + (i+4)); }
    }
  }
  SpreadsheetApp.getUi().alert("Beres! " + sukses + " file terkunci.");
}

function kirimLaporanPDFDosenWali() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const angkatan = sheet.getName(); 
  const data = sheet.getRange(4, 1, sheet.getLastRow() - 3, 10).getValues(); 
  const prodiBaris = data[0][2]; 
  const bulanIndo = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const periode = `${bulanIndo[new Date().getMonth()]}_${new Date().getFullYear()}`;

  const folderTujuan = getOrCreateFolder(getOrCreateFolder(DriveApp.getFolderById(ID_FOLDER_WALI_ROOT), prodiBaris), angkatan.toString()); 

  let rekapWali = {};
  data.forEach(row => {
    if (row[7] && row[7].includes("@") && row[9]) {
      if (!rekapWali[row[7]]) rekapWali[row[7]] = { nama: row[6], siswa: [] };
      try {
        let vals = SpreadsheetApp.openByUrl(row[9]).getSheetByName("Dashboard").getRange("B2:B23").getValues();
        rekapWali[row[7]].siswa.push({ npm: vals[1][0], nama: vals[0][0], int: vals[8][0], kep: vals[9][0], sos: vals[10][0], pre: vals[11][0], total: vals[12][0], lulus: vals[20][0], final: vals[21][0] });
      } catch(e) {}
    }
  });

  for (let email in rekapWali) {
    let wali = rekapWali[email];
    let tempFile = DriveApp.getFileById(ID_DOC_TEMPLATE_WALI).makeCopy(`Temp_${wali.nama}`);
    let doc = DocumentApp.openById(tempFile.getId());
    let body = doc.getBody();
    body.replaceText('{{NamaWali}}', wali.nama);
    body.replaceText('{{Prodi}}', prodiBaris);
    body.replaceText('{{Tanggal}}', periode);
    setupTableEAC(body.appendTable(), wali.siswa);
    doc.saveAndClose();
    let pdf = tempFile.getAs('application/pdf').setName(`Rekap_EAC_${wali.nama}_${periode}.pdf`);
    folderTujuan.createFile(pdf);
    MailApp.sendEmail(email, `[LAPORAN EAC] Rekap Wali - ${prodiBaris}`, `Terlampir rekap EAC.`, { attachments: [pdf] });
    tempFile.setTrashed(true);
  }
  SpreadsheetApp.getUi().alert("✅ Laporan Dosen Wali Terkirim!");
}

function setupTableEAC(table, dataSiswa) {
  let headerRow = table.appendTableRow();
  ["No", "NPM", "Nama", "Int", "Kep", "Sos", "Pre", "Total", "Status", "Final"].forEach(h => {
    headerRow.appendTableCell(h).setBackgroundColor("#f3f3f3").getChild(0).asParagraph().setBold(true).setFontSize(9);
  });
  dataSiswa.forEach((s, idx) => {
    let tr = table.appendTableRow();
    [(idx+1).toString(), s.npm, s.nama, s.int, s.kep, s.sos, s.pre, s.total, s.lulus, s.final].forEach(txt => {
      tr.appendTableCell(txt.toString()).getChild(0).asParagraph().setFontSize(9);
    });
  });
}

function getOrCreateFolder(parent, name) {
  let f = parent.getFoldersByName(name);
  return f.hasNext() ? f.next() : parent.createFolder(name);
}

// ==========================================
// UPDATE MASSAL: FORMULA B21/B22 + CONDITIONAL FORMATTING B16:B18
// ==========================================
function updateDashboardMassal() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const lastRow = sheet.getLastRow();
  const ui = SpreadsheetApp.getUi();

  if (lastRow < 4) {
    ui.alert("Data tidak ditemukan di baris 4 ke bawah.");
    return;
  }

  const konfirmasi = ui.alert(
    "Konfirmasi",
    `Update formula B21/B22 dan Conditional Formatting B16:B18 untuk semua mahasiswa di tab [${sheet.getName()}]?`,
    ui.ButtonSet.YES_NO
  );
  if (konfirmasi != ui.Button.YES) return;

  const data = sheet.getRange(4, 1, lastRow - 3, 10).getValues(); // kolom A-J
  let berhasil = 0;
  let gagal = 0;

  const formulaB21 = '=SPARKLINE(B14, {"charttype", "bar"; "max", IFS(B5<=2022, 23, B5=2023, 35, B5=2024, 52, B5=2025, 70, B5=2026, 70); "color1", "#4285F4"})';
  const formulaB22 = '=IFS(B5 <= 2022, IF(B14 >= 23, "LULUS", "BELUM CUKUP"), B5 = 2023, IF(B14 >= 35, "LULUS", "BELUM CUKUP"), B5 = 2024, IF(B14 >= 52, "LULUS", "BELUM CUKUP"), B5 = 2025, IF(AND(B14>=70, B10>=10, B11>=10, B12>=15, B13>=15, E17="Valid", E18="Valid"), "LULUS", "BELUM CUKUP"), B5 = 2026, IF(AND(B14>=70, B10>=10, B11>=10, B12>=15, B13>=15, E17="Valid", E18="Valid"), "LULUS", "BELUM CUKUP"))';
  const TARGET_RANGE_A1 = "B16:B18";

  data.forEach((row, index) => {
    const urlFile = row[9]; // Kolom J

    if (urlFile && urlFile.toString().includes("spreadsheets")) {
      try {
        const studentSS = SpreadsheetApp.openByUrl(urlFile);
        const dash = studentSS.getSheetByName("Dashboard");

        if (dash) {
          // 1. Perbaiki formula B21 & B22
                    // 1. Perbaiki formula B21 & B22
          dash.getRange("B21").setFormula(formulaB21);
          dash.getRange("B22").setFormula(formulaB22);

          // 1b. Perbaiki label A16 jadi dinamis sesuai angkatan
          dash.getRange("A16").setFormula('="Program Wajib Angkatan "&$B$5');

                    // 2. Perbaiki Conditional Formatting baris 16-18 (hapus SEMUA rule lama yang overlap baris 16-18)
          let rules = dash.getConditionalFormatRules();
          let rulesBaru = rules.filter(rule => {
            let ranges = rule.getRanges();
            let overlapBaris16to18 = ranges.some(r => {
              let startRow = r.getRow();
              let endRow = r.getLastRow();
              return startRow <= 18 && endRow >= 16; // ada irisan dengan baris 16-18
            });
            return !overlapBaris16to18; // simpan yang TIDAK overlap
          });

          const targetRange = dash.getRange("A16:E18"); // pakai range asli, bukan cuma kolom B
          const ruleBaru = SpreadsheetApp.newConditionalFormatRule()
            .whenFormulaSatisfied('=$B$5<2025')
            .setStrikethrough(true)
            .setRanges([targetRange])
            .build();

          rulesBaru.push(ruleBaru);
          dash.setConditionalFormatRules(rulesBaru);

          berhasil++;
        } else {
          gagal++;
          console.log("Baris " + (index + 4) + ": sheet 'Dashboard' tidak ditemukan.");
        }
      } catch (e) {
        gagal++;
        console.log("Error baris " + (index + 4) + ": " + e.message);
      }
    }
  });

  ui.alert(`✅ Selesai!\n\nBerhasil update: ${berhasil} file.\nGagal: ${gagal} file.`);
}

function cekRangeCFStudentFile() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getActiveSheet();
  const range = sheet.getActiveRange();
  const rowIndex = range.getRow();

  const urlFile = sheet.getRange(rowIndex, 10).getValue(); // Kolom J
  const studentSS = SpreadsheetApp.openByUrl(urlFile);
  const dash = studentSS.getSheetByName("Dashboard");

  const rules = dash.getConditionalFormatRules();
  rules.forEach((rule, idx) => {
    const ranges = rule.getRanges().map(r => r.getA1Notation());
    const formula = rule.getBooleanCondition() ? rule.getBooleanCondition().getCriteriaValues() : "N/A";
    Logger.log(`Rule #${idx}: Range = [${ranges.join(", ")}] | Formula = ${formula}`);
  });

  SpreadsheetApp.getUi().alert("Cek Logger (Ctrl+Enter atau View > Logs) untuk hasilnya.");
}

