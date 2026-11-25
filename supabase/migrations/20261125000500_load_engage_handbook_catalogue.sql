-- Buku Pedoman Program ENGAGE FTR UNPAR v1.0, Tabel 1–5.
-- Page numbers below are printed page numbers, not PDF page indices.
insert into public.catalogue_entries
  (policy_version_id, bucket, title, points, source_table, source_row, source_page, review_note)
select v.id, e.bucket::public.eac_credit_bucket, e.title, e.points,
  e.source_table, e.source_row, e.source_page,
  case when e.source_table = 2 and e.source_row between 1 and 9 then
    'Workshop mencakup kegiatan Bela Negara sesuai catatan Tabel 2.'
  else e.review_note end
from public.policy_versions v
cross join (values
  (1, 1, 5, 'siap', 'SIAP Universitas', 5, null),
  (1, 2, 5, 'fye', 'First Year Experience', 15, 'Pedoman First Year Experience diatur terpisah.'),

  (2, 1, 5, 'intellectual', 'Workshop/Seminar-Internasional-Pembicara', 5, null),
  (2, 2, 5, 'intellectual', 'Workshop/Seminar-Internasional-Moderator', 4, null),
  (2, 3, 5, 'intellectual', 'Workshop/Seminar-Internasional-Peserta', 1, null),
  (2, 4, 5, 'intellectual', 'Workshop/Seminar-Nasional-Pembicara', 4, null),
  (2, 5, 5, 'intellectual', 'Workshop/Seminar-Nasional-Moderator', 3, null),
  (2, 6, 5, 'intellectual', 'Workshop/Seminar-Nasional-Peserta', 1, null),
  (2, 7, 5, 'intellectual', 'Workshop/Seminar-Lokal-Pembicara', 3, null),
  (2, 8, 5, 'intellectual', 'Workshop/Seminar-Lokal-Moderator', 2, null),
  (2, 9, 5, 'intellectual', 'Workshop/Seminar-Lokal-Peserta', 1, null),
  (2, 10, 5, 'intellectual', 'Asisten-Penelitian Ilmiah', 10, null),
  (2, 11, 5, 'intellectual', 'Asisten-Co Fasilitator Program Kampus', 5, null),
  (2, 12, 5, 'intellectual', 'Asisten-Laboratorium-Staff', 5, null),
  (2, 13, 5, 'intellectual', 'Asisten-Koord Asisten', 7, null),
  (2, 14, 5, 'intellectual', 'Asisten-Penyusun/Penulis Modul Ajar', 5, null),
  (2, 15, 5, 'intellectual', 'Penulisan Artikel-Jurnal Nasional', 10, null),
  (2, 16, 5, 'intellectual', 'Penulisan Artikel-Jurnal Internasional', 15, null),
  (2, 17, 5, 'intellectual', 'Penulisan Artikel-Media Massa/Tulisan Populer', 5, null),
  (2, 18, 5, 'intellectual', 'Program DIKTI-Submit Proposal', 5, null),
  (2, 19, 6, 'intellectual', 'Program DIKTI-Lolos Seleksi', 10, null),
  (2, 20, 6, 'intellectual', 'Pendaftaran Paten', 10, null),
  (2, 21, 6, 'intellectual', 'Karya cipta lagu / seni tari yang telah dipublikasikan / dipentaskan dan diakui', 7, null),
  (2, 22, 6, 'intellectual', 'Juri/Pelatih Kompetisi tingkat Nasional', 4, null),
  (2, 23, 6, 'intellectual', 'Juri/Pelatih Kompetisi tingkat Internasional', 5, null),
  (2, 24, 6, 'intellectual', 'Studi Pabrik - 1 Lokasi', 5, null),
  (2, 25, 6, 'intellectual', 'Studi Pabrik - 2 Lokasi', 10, null),
  (2, 26, 6, 'intellectual', 'Studi Pabrik - 3 Lokasi', 15, null),

  (3, 1, 6, 'leadership', 'Kepanitiaan (Ketua, Wakil, Sekretaris, Bendahara)', 5, null),
  (3, 2, 6, 'leadership', 'Kepanitiaan (Koord Divisi)', 3, null),
  (3, 3, 6, 'leadership', 'Kepanitiaan (Anggota)', 2, null),
  (3, 4, 6, 'leadership', 'Ormawa (Ketua, Wakil, Sekretaris, Bendahara)', 8, null),
  (3, 5, 6, 'leadership', 'Ormawa (Koord Bidang)', 6, null),
  (3, 6, 6, 'leadership', 'Ormawa (Staf Bidang)', 4, null),
  (3, 7, 6, 'leadership', 'Ormawa (Anggota)', 2, null),
  (3, 8, 6, 'leadership', 'Organisasi Lainnya-Lokal (Ketua, Wakil, Sekretaris, Bendahara)', 5, null),
  (3, 9, 6, 'leadership', 'Organisasi Lainnya-Lokal (Koord Bidang)', 3, null),
  (3, 10, 6, 'leadership', 'Organisasi Lainnya-Lokal (Staff Bidang)', 2, null),
  (3, 11, 6, 'leadership', 'Organisasi Lainnya-Lokal (Anggota)', 1, null),
  (3, 12, 6, 'leadership', 'Organisasi Lainnya-Nasional (Ketua, Wakil, Sekretaris, Bendahara)', 8, null),
  (3, 13, 6, 'leadership', 'Organisasi Lainnya-Nasional (Koord Bidang)', 6, null),
  (3, 14, 6, 'leadership', 'Organisasi Lainnya-Nasional (Staff Bidang)', 4, null),
  (3, 15, 6, 'leadership', 'Organisasi Lainnya-Nasional (Anggota)', 2, null),
  (3, 16, 6, 'leadership', 'Organisasi Lainnya-Internasional (Ketua, Wakil, Sekretaris, Bendahara)', 10, null),
  (3, 17, 6, 'leadership', 'Organisasi Lainnya-Internasional (Koord Bidang)', 8, null),
  (3, 18, 7, 'leadership', 'Organisasi Lainnya-Internasional (Staff Bidang)', 6, null),
  (3, 19, 7, 'leadership', 'Organisasi Lainnya-Internasional (Anggota)', 4, null),

  (4, 1, 7, 'social', 'Donor Darah', 2, null),
  (4, 2, 7, 'social', 'Pengabdian kepada masyarakat < 1 bulan', 5, null),
  (4, 3, 7, 'social', 'Pengabdian kepada masyarakat 1-3 bulan', 10, 'Durasi tepat 3 bulan perlu ditinjau.'),
  (4, 4, 7, 'social', 'Pengabdian kepada masyarakat 3-6 bulan', 15, 'Durasi tepat 3 bulan perlu ditinjau.'),
  (4, 5, 7, 'social', 'Pengabdian kepada masyarakat > 6 bulan', 20, null),
  (4, 6, 7, 'social', 'Fasilitator First Year Experience', 20, null),

  (5, 1, 7, 'competitive', 'Kompetisi-Internal Prodi-Juara', 10, null),
  (5, 2, 7, 'competitive', 'Kompetisi-Internal Prodi-Peserta', 5, null),
  (5, 3, 7, 'competitive', 'Kompetisi-Internal UNPAR-Juara', 15, null),
  (5, 4, 7, 'competitive', 'Kompetisi-Internal UNPAR-Peserta', 10, null),
  (5, 5, 7, 'competitive', 'Kompetisi-Regional-Juara', 20, null),
  (5, 6, 7, 'competitive', 'Kompetisi-Regional-Peserta', 15, null),
  (5, 7, 7, 'competitive', 'Kompetisi-Nasional Non BELMAWA-Juara', 25, null),
  (5, 8, 7, 'competitive', 'Kompetisi-Nasional Non BELMAWA-Peserta', 20, null),
  (5, 9, 7, 'competitive', 'Kompetisi-Nasional BELMAWA-Juara', 30, null),
  (5, 10, 7, 'competitive', 'Kompetisi-Nasional BELMAWA-Peserta', 25, null),
  (5, 11, 7, 'competitive', 'Kompetisi-Internasional-Juara', 35, null),
  (5, 12, 7, 'competitive', 'Kompetisi-Internasional-Peserta', 30, null)
) as e(source_table, source_row, source_page, bucket, title, points, review_note)
where v.version = 'ENGAGE-2025-v1.0';
