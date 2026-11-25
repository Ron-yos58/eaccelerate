# Product Steering — EACcelerate

EACcelerate adalah sistem web terpusat untuk ENGAGE Activity Credit (EAC) FTR UNPAR. Produk menggantikan workbook EAC pribadi dengan alur website yang dapat diaudit untuk Teknik Industri, Teknik Kimia, dan Teknik Mekatronika.

## Policy authority

`Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf` beserta SK Dekan di dalamnya adalah satu-satunya sumber kebijakan EAC. Dokumen di `docs/spec/` adalah terjemahan implementasi. Bila ada perbedaan, pedoman menang; kasus yang belum diatur menjadi `pending_policy` sampai ada keputusan berwenang.

## Product outcome

Mahasiswa menggunakan akun Google `@unpar.ac.id` untuk mengirim kegiatan dan bukti; Admin Prodi meninjau, menyetujui, memfinalisasi, dan menerbitkan dokumen; Dosen Wali melihat mahasiswa bimbingannya. Sistem menghitung progres hanya dari kegiatan yang disetujui dan melindungi data yang telah difinalisasi.

## Product invariants

- Data EAC terpusat adalah sumber kebenaran; spreadsheet mahasiswa bukan bagian dari alur produk.
- Kebijakan yang belum lengkap menghasilkan `pending_policy`, bukan kelayakan otomatis.
- Hanya submission berstatus `approved` yang menambah poin.
- Finalisasi mengunci record dan menghasilkan snapshot yang menjadi sumber PDF resmi.
- Perubahan keputusan, finalisasi, dokumen, dan batch operation selalu dapat diaudit.
- Mahasiswa hanya melihat datanya sendiri; Dosen Wali hanya melihat mahasiswa bimbingannya; stakeholder agregat tidak memperoleh identitas mahasiswa.
- Retry tidak menggandakan PDF atau notifikasi.

## Roles

| Role | Primary job |
| --- | --- |
| Student | Mengirim bukti, mengikuti status, dan memahami kekurangan EAC pribadi. |
| Programme Admin | Mengelola scope, roster, kebijakan/katalog, review, finalisasi, dokumen, dan operasi batch. |
| Dosen Wali | Memantau mahasiswa bimbingan dan menerima rekap term. |
| Deputy Dean | Memverifikasi atau menyetujui laporan scope penugasan. |
| Manager | Melihat agregat yang disetujui. |

## Working rule

Saat mengubah perilaku produk, baca terlebih dahulu `docs/spec/requirements.md`. Untuk aturan implementasi, state, atau akses, baca `docs/spec/design.md`; untuk batas dan urutan pekerjaan, baca `docs/spec/task.md` dan `docs/spec/blueprint.md`.
