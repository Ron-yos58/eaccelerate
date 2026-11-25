# EACcelerate sistem — Dokumen Kebutuhan Produk (PRD)

**Status:** Draf untuk ditinjau; disusun berdasarkan proposal, panduan Admin Prodi, cuplikan Apps Script, dan [Buku Pedoman Program ENGAGE FTR UNPAR](<./Buku Pedoman_Program ENGAGE FTR UNPAR_A4.pdf>).

## Pernyataan Masalah

Administrasi ENGAGE Activity Credit (EAC) mencakup pengelolaan daftar mahasiswa, pencatatan kegiatan, pemeriksaan bukti, pemantauan capaian, finalisasi, penerbitan surat resmi, rekap dosen wali, dan pengarsipan. Ketika proses tersebut tersebar di berbagai file dan dikerjakan berulang secara manual, pekerjaan administratif dapat berulang, data berisiko tidak mutakhir atau tidak konsisten, komunikasi dapat terlambat, dan dokumen akhir sulit dipastikan sudah mencerminkan kegiatan yang terakhir disetujui. Penggunaan workbook terpisah juga membuat mahasiswa dan Admin harus berpindah antarfile untuk mengisi, meninjau, dan memantau progres.

Fakultas Teknologi Rekayasa membutuhkan alur yang konsisten untuk Teknik Industri, Teknik Kimia, dan Teknik Mekatronika. Admin Prodi memerlukan pemantauan tingkat angkatan yang andal; mahasiswa membutuhkan tempat yang jelas untuk mencatat kegiatan dan melihat progres; sedangkan Dosen Wali membutuhkan rekap mahasiswa yang akurat.

Kebijakan Dekan melalui Program ENGAGE mendorong prestasi dan daya saing mahasiswa serta pengembangan kompetensi, soft skill, kualifikasi profesional, dan karakter melalui kegiatan ekstrakurikuler. Pencatatan kegiatan menjadi syarat wajib yudisium. Ketentuan umum menetapkan minimal 70 EAC, dengan kegiatan tahun kedua hingga keempat dalam empat pilar: intelektual, kepemimpinan, sosial, dan kompetitif atau prestasi. Rincian tahun pertama dan penyesuaian menurut angkatan mengikuti buku pedoman sebagaimana dijelaskan di bawah.

Saat ini data aktivitas dan prestasi mahasiswa belum terhimpun dalam satu basis data yang sama. Hal ini menyulitkan pemantauan capaian serta penyediaan data yang dibutuhkan program studi untuk akreditasi dan promosi.

## Solusi

Menyediakan website **EACcelerate sistem** sebagai tempat mahasiswa login, mencatat kegiatan, mengirim bukti, dan melihat progresnya secara langsung. Mahasiswa tidak menerima atau mengisi workbook EAC. Dashboard Admin Prodi mengelola data dan pengajuan mahasiswa dalam sistem yang sama; Admin meninjau bukti dan memantau progres, lalu memfinalisasi data yang memenuhi syarat. Sistem menghimpun data kegiatan dan prestasi dalam basis data terpadu untuk mendukung kebutuhan operasional serta penyediaan informasi akreditasi dan promosi sesuai kewenangan akses. Sistem menghasilkan PDF EAC individual dan rekap Dosen Wali, kemudian menyimpannya dalam arsip yang terstruktur. Google Workspace dapat dimanfaatkan untuk layanan pendukung sesuai hasil penentuan arsitektur.

Alur harus dapat ditelusuri dan dilanjutkan dengan aman setelah kegagalan parsial. Data yang telah difinalisasi harus terlindungi dari perubahan yang tidak disengaja, dan pembatasan akses harus sesuai dengan kebijakan finalisasi yang disepakati. Alur bisnis inti harus sama untuk ketiga program studi.

### Tujuan

- Mengelola siklus EAC dari persiapan angkatan hingga pelaporan melalui alur yang mudah dipahami.
- Mengurangi pengisian data berulang dan pembuatan dokumen secara manual.
- Memungkinkan mahasiswa mengisi kegiatan dan memantau progres langsung melalui website setelah login, tanpa workbook individual.
- Menjaga konsistensi antara data mahasiswa, hasil pemantauan, status final, dan PDF yang diterbitkan.
- Memudahkan Admin melihat bukti yang belum selesai dan menentukan tindak lanjut.
- Memberikan notifikasi dan ringkasan analitik yang relevan kepada setiap stakeholder non-mahasiswa tanpa membuka data di luar kewenangannya.
- Melindungi data yang telah difinalisasi serta menyimpan salinan dokumen resmi yang mudah ditemukan kembali.
- Menerapkan ketentuan kegiatan, bukti, penilaian, dan kelayakan sesuai pedoman ENGAGE serta kebijakan yang berlaku untuk angkatan mahasiswa.
- Menyediakan informasi aktivitas dan prestasi mahasiswa bagi program studi untuk kebutuhan akreditasi dan promosi, sesuai kewenangan akses dan kebijakan privasi.
- Menyediakan narasi yang siap digunakan untuk menjelaskan pengguna, alur kerja, arsitektur, manfaat, rencana penerapan, dan biaya proyek.

### Ukuran Keberhasilan

Tetapkan nilai awal sebelum menentukan target numerik. Ukur:

- Waktu administrasi per angkatan dan per mahasiswa.
- Kelengkapan dan kemutakhiran data mahasiswa yang dipantau.
- Jumlah operasi pembuatan file atau PDF yang gagal maupun terduplikasi.
- Waktu yang dibutuhkan untuk menemukan kembali surat mahasiswa atau rekap Dosen Wali.
- Proporsi data yang telah difinalisasi dengan status, bukti yang disetujui, dan data dokumen yang sesuai.
- Masukan mahasiswa dan Admin mengenai kejelasan status dan langkah berikutnya.
- Ketepatan penerima notifikasi dan kesesuaian cakupan data dashboard dengan peran penerima.
- Tidak adanya data mahasiswa yang dapat diidentifikasi pada dashboard agregat stakeholder non-operasional.

## Dasar Kebijakan dan Kebutuhan dari Buku Pedoman

Buku Pedoman Pelaksanaan Program ENGAGE versi 1.0, ditetapkan 1 November 2025, merupakan bagian dari **SK Dekan Nomor III/FTR-SKD/2025-11/012**. Rujukan halaman di bawah menggunakan nomor halaman tercetak pada buku. Jika terdapat perubahan kebijakan setelah versi ini, pemilik kebijakan harus menetapkan versi yang berlaku sebelum aturan diterapkan.

### Cakupan kegiatan dan kelayakan

Berdasarkan Bab 1–3 (halaman 3–4):

- Program tahun pertama mencakup SIAP dan First Year Experience (FYE). Kegiatan tahun kedua hingga keempat dikelompokkan dalam pilar **intelektual, kepemimpinan, sosial, dan kompetitif**. Pedoman FYE diatur terpisah.
- Ketentuan umum menetapkan minimal **70 EAC**, terdiri atas 20 poin tahun pertama (SIAP 5 dan FYE 15) serta minimal 50 poin pada empat pilar: intelektual 10, kepemimpinan 10, sosial 15, dan kompetitif 15.
- Penyesuaian menurut angkatan pada pedoman:

  | Angkatan | Ketentuan minimum |
  | --- | --- |
  | 2021 dan 2022 | Total 23 EAC dari pilar mana pun. |
  | 2023 | Total 35 EAC dari pilar mana pun. |
  | 2024 | Total 52 EAC dari pilar mana pun. |
  | 2025 | Total 70 EAC dan minimum masing-masing pilar sesuai ketentuan di atas. |

- Sistem harus menghitung dan menampilkan poin yang telah disetujui, kekurangan total, kekurangan per pilar ketika berlaku, dan status kelayakan menurut aturan angkatan. Pengajuan yang belum disetujui tidak dihitung sebagai poin yang telah disetujui.
- Pedoman tidak merinci aturan angkatan setelah 2025 pada daftar penyesuaian tersebut. Penerapan syarat SIAP dan FYE dalam penyesuaian angkatan 2025, serta aturan untuk angkatan lain yang tidak tercantum, perlu dikonfirmasi pemilik kebijakan; sistem tidak boleh menyatakan memenuhi syarat secara otomatis jika aturan yang diperlukan belum ditetapkan.

### Katalog dan bukti kegiatan

Berdasarkan Bab 2–3 dan Tabel 1–5 (halaman 4–7):

- Setiap pengajuan harus disertai bukti resmi yang berlaku. Sertifikat harus diterbitkan lembaga kredibel; untuk kegiatan internal UNPAR, sertifikat yang diakui ditandatangani pejabat DITMAWA, fakultas, atau program studi. Untuk kegiatan yang tidak diselenggarakan lembaga di bawah UNPAR, selain sertifikat diperlukan dokumentasi foto kegiatan/penyelenggaraan atau publikasi media massa yang sesuai.
- Website harus memungkinkan mahasiswa mencatat kegiatan, memilih jenis dan pilar yang relevan, serta menyerahkan bukti yang dapat diakses Admin. Admin memeriksa kesesuaian kegiatan, pilar, poin, dan bukti sebelum menyetujui atau meminta perbaikan.
- Katalog kegiatan dan bobot EAC mengacu pada Tabel 1–5 buku pedoman, termasuk perbedaan berdasarkan peran, tingkat kegiatan, durasi, atau hasil yang tercantum. Sistem harus menyimpan kategori dan bobot yang berlaku bagi pengajuan serta menggunakan nilai yang disetujui Admin dalam perhitungan.
- Kegiatan dapat diapresiasi pada satu atau lebih pilar yang sesuai selama tidak menginduk pada mata kuliah. Kegiatan yang sudah diapresiasi dalam MBKM atau MBKM Berdampak dan dikonversi secara akademik tidak diapresiasi ganda, dengan pengecualian prestasi kejuaraan dan kegiatan terkait artikel ilmiah. Sistem perlu menyediakan informasi yang membantu Admin memeriksa ketentuan ini; aturan pembagian poin lintas pilar dan cara memeriksa pengecualian perlu dikonfirmasi sebelum diotomatisasi.
- Penilaian aktivitas yang belum tercantum dalam pedoman ditentukan kemudian berdasarkan kebijakan Dekan (Bab 5, halaman 8). Pengajuan tersebut tidak boleh otomatis diberi poin tanpa keputusan yang berwenang.

### POB semesteran dan penyesuaian website

Berdasarkan Tabel 6 (halaman 8), prosedur saat ini mencakup pengumpulan bukti, pengajuan, verifikasi dan revisi, laporan capaian kepada Deputi Dekan, persetujuan, pengumuman, serta penyimpanan hasil tervalidasi. Tabel menggunakan Google Sheet individual dan tautan Drive; untuk produk ini langkah tersebut **digantikan oleh pengisian dan pengelolaan melalui website**, bukan pengiriman workbook kepada mahasiswa.

- Mahasiswa mengajukan kegiatan beserta bukti melalui website; Admin memeriksa kesesuaian kegiatan, pilar, poin, dan bukti, lalu meminta perbaikan bila diperlukan. Mahasiswa dapat memperbaiki pengajuan yang diminta; hasil yang telah diverifikasi dilindungi dari perubahan yang tidak berwenang.
- Admin menyiapkan laporan capaian per mahasiswa dan pilar per program studi serta laporan agregat untuk diverifikasi dan disetujui Deputi Dekan. Mekanisme persetujuan, pengumuman hasil kepada mahasiswa, dan penyerahan arsip tervalidasi kepada DITMAWA dalam website atau layanan pendukung perlu ditetapkan dengan pihak terkait. Akses dan publikasi harus tetap mengikuti batas kewenangan dan privasi pada PRD ini.
- POB menyebut pengajuan pada minggu pertama setelah UAS, verifikasi pada minggu pertama dan kedua, revisi pada minggu ketiga, serta pemeriksaan revisi pada minggu keempat setelah UAS genap. POB juga menyatakan kegiatan dengan tanggal sertifikat lebih dari satu tahun tidak dapat diajukan. Cakupan semester dan cara menghitung batas satu tahun perlu dikonfirmasi; tanggal operasional yang telah disetujui harus dapat diumumkan kepada mahasiswa dan Admin, tanpa menetapkan asumsi tambahan sebagai kebijakan.

## Cerita Pengguna

1. Sebagai Admin Prodi, saya ingin menyiapkan daftar mahasiswa yang memuat program studi, identitas, kontak, dan data Dosen Wali, agar sistem dapat membuat dan mengarahkan catatan EAC setiap mahasiswa dengan benar.
2. Sebagai Admin Prodi, saya ingin menyiapkan akses website untuk setiap mahasiswa yang memenuhi syarat, agar mahasiswa dapat menggunakan catatan EAC pribadinya.
3. Sebagai Admin Prodi, saya ingin melihat status kesiapan akses setiap mahasiswa pada dashboard angkatan, agar saya mengetahui siapa yang belum dapat menggunakan sistem.
4. Sebagai mahasiswa, saya ingin login ke website EAC dengan petunjuk yang jelas, agar saya dapat mulai mengisi kegiatan tanpa menerima workbook.
5. Sebagai mahasiswa, saya ingin mencatat kegiatan pada pilar EAC yang sesuai, agar capaian saya tersusun dengan baik untuk ditinjau.
6. Sebagai mahasiswa, saya ingin melihat total poin per pilar, progres keseluruhan, dan status kelayakan, agar saya memahami hal yang masih perlu dipenuhi sebelum finalisasi.
7. Sebagai Admin, saya ingin meninjau rincian kegiatan dan bukti pendukung yang dikirim mahasiswa, agar poin hanya diberikan untuk pengajuan yang telah diperiksa.
8. Sebagai Admin, saya ingin menandai bukti sebagai valid atau ditolak dan memberikan alasan jika perlu diperbaiki, agar mahasiswa mengetahui tindakan yang perlu dilakukan.
9. Sebagai Admin, saya ingin melihat bukti yang masih tertunda pada dashboard angkatan, agar saya dapat menentukan prioritas tindak lanjut.
10. Sebagai Admin, saya ingin melihat progres dan status final berdasarkan data mahasiswa di sistem, agar dashboard angkatan mencerminkan hasil peninjauan terbaru.
11. Sebagai Admin, saya ingin sistem menerapkan aturan kelayakan EAC sesuai angkatan yang telah disetujui, agar penilaian mahasiswa konsisten dengan kebijakan yang berlaku.
12. Sebagai Admin, saya ingin mengidentifikasi mahasiswa yang memenuhi seluruh persyaratan finalisasi, agar saya hanya memproses catatan yang memang siap difinalisasi.
13. Sebagai Admin, saya ingin finalisasi mencegah perubahan yang tidak disengaja pada catatan yang telah disetujui, agar dokumen yang diterbitkan tetap sesuai dengan data hasil peninjauan.
14. Sebagai Admin, saya ingin melihat pratinjau PDF resmi seorang mahasiswa tanpa mengirimkannya, agar saya dapat memeriksa dokumen sebelum diterbitkan.
15. Sebagai Admin, saya ingin membuat dan mengirim PDF EAC resmi untuk mahasiswa yang dipilih dan memenuhi syarat, agar mahasiswa menerima catatan formal atas poin yang disetujui.
16. Sebagai Admin, saya ingin memproses mahasiswa yang memenuhi syarat secara massal dan melanjutkan proses dengan aman setelah kegagalan parsial, agar pekerjaan yang sudah selesai tidak perlu diulang.
17. Sebagai mahasiswa, saya ingin PDF resmi memuat identitas, total EAC yang disetujui, dan rincian kegiatan valid terbaru, agar dokumen tersebut akurat dan bermanfaat.
18. Sebagai Admin, saya ingin surat yang diterbitkan memiliki nomor unik yang dapat ditelusuri dan tersimpan dalam arsip terstruktur, agar dokumen dapat diverifikasi dan ditemukan kembali.
19. Sebagai Dosen Wali, saya ingin menerima satu rekap setiap semester yang memuat mahasiswa bimbingan saya, agar saya dapat memeriksa status EAC tanpa membuka setiap catatan mahasiswa.
20. Sebagai Admin, saya ingin rekap Dosen Wali hanya memuat mahasiswa bimbingan yang tepat beserta status valid terbaru, agar informasi yang diterima akurat.
21. Sebagai Admin, saya ingin akses ke catatan mahasiswa mengikuti kebijakan peran serta finalisasi yang disepakati, agar data terlindungi tanpa menghalangi proses peninjauan yang sah.
22. Sebagai pengelola fakultas, saya ingin alur dan arti status inti sama untuk Teknik Industri, Teknik Kimia, dan Teknik Mekatronika, agar administrasi dan pelatihan konsisten.
23. Sebagai Admin, saya ingin kegagalan dan data yang dilewati dalam proses massal ditampilkan dengan alasan yang dapat ditindaklanjuti, agar masalah bisa diperbaiki tanpa menganggap proses berhasil padahal belum.
24. Sebagai penyaji proyek, saya ingin PRD menyusun masalah, solusi, alur kerja, pemangku kepentingan, manfaat, rencana penerapan, dan risiko menjadi satu cerita yang runtut, agar proyek dapat dipresentasikan dengan jelas kepada pengambil keputusan fakultas.
25. Sebagai Admin Prodi, saya ingin menerima notifikasi email untuk pengajuan bukti baru, pekerjaan yang tertunda, dan kegagalan proses yang memerlukan tindakan, agar tindak lanjut tidak terlewat.
26. Sebagai mahasiswa, saya ingin menerima notifikasi email ketika bukti saya ditinjau, perlu diperbaiki, atau PDF resmi tersedia, agar saya mengetahui status dan tindakan berikutnya.
27. Sebagai Dosen Wali, saya ingin melihat dashboard analitik hanya untuk mahasiswa bimbingan saya dan menerima pemberitahuan atas perubahan status yang relevan, agar saya dapat memantau mereka tanpa membuka catatan satu per satu.
28. Sebagai pengelola fakultas atau program studi, saya ingin melihat dashboard analitik agregat per program studi dan angkatan, agar dapat memantau kemajuan tanpa mengakses rincian mahasiswa yang tidak diperlukan.
29. Sebagai stakeholder non-operasional (misalnya dosen lain, alumni, masyarakat, atau mitra), saya ingin melihat ringkasan analitik agregat tanpa identitas mahasiswa, agar memperoleh gambaran capaian EAC tanpa mengakses data pribadi.
30. Sebagai pemilik proses, saya ingin notifikasi dan dashboard mengikuti peran serta penugasan penerima, agar informasi hanya tersedia kepada pihak yang berwenang.
31. Sebagai mahasiswa, saya ingin mengetahui ketentuan pengajuan, bukti yang diperlukan, tenggat, dan kekurangan poin yang berlaku bagi angkatan saya, agar saya dapat melengkapi persyaratan dengan benar.
32. Sebagai Admin Prodi, saya ingin menggunakan katalog kegiatan dan bobot yang sesuai pedoman serta mengidentifikasi pengajuan yang memerlukan keputusan kebijakan, agar penilaian dapat ditelusuri.
33. Sebagai Deputi Dekan, saya ingin memverifikasi dan menyetujui laporan capaian yang disiapkan Admin, agar hasil semesteran dapat ditindaklanjuti sesuai POB.
34. Sebagai pengelola program studi, saya ingin memperoleh informasi aktivitas dan prestasi mahasiswa untuk akreditasi dan promosi sesuai kewenangan, agar data tersebut dapat dimanfaatkan tanpa menghimpunnya dari berbagai file.

## Keputusan Implementasi

- **Platform:** Website menjadi antarmuka mahasiswa dan Admin. Google Workspace, termasuk Drive, template Google Docs, dan Apps Script, dapat dimanfaatkan sebagai layanan pendukung; teknologi website, penyimpanan data, dan integrasinya perlu ditentukan sebelum implementasi.
- **Data terpadu:** Aktivitas, prestasi, bukti, status peninjauan, dan capaian dihimpun dalam satu basis data sistem. Bentuk penyimpanan bukti dan mekanisme penyediaan data untuk akreditasi serta promosi perlu ditentukan sesuai kebijakan akses dan privasi.
- **Model operasional:** Dashboard angkatan berfungsi sebagai pusat kendali Admin; setiap mahasiswa memiliki catatan EAC pribadi di sistem dan mengisinya melalui website, bukan melalui workbook individual.
- **Akses mahasiswa:** Mahasiswa login ke website dan hanya dapat melihat serta mengelola catatan EAC miliknya sesuai status finalisasi. Mekanisme autentikasi, penyediaan akun, dan pemulihan akses perlu ditentukan sebelum implementasi.
- **Alur inti:** Menstandardisasi persiapan angkatan dan akses mahasiswa, pengisian kegiatan dan pengiriman bukti melalui website, pemeriksaan bukti, pemantauan, penentuan kelayakan, finalisasi, penerbitan PDF individual, pelaporan Dosen Wali, dan pengarsipan.
- **Kesetaraan antarprogram:** Memperlakukan ketiga program sebagai satu alur produk dengan data dan konfigurasi yang dapat berbeda. Perbedaan pada script yang ada perlu diselaraskan sebelum kesetaraan fitur dinyatakan tercapai.
- **Ketertelusuran data dan dokumen:** Mencatat identitas catatan EAC, status akses dan pemrosesan/finalisasi, referensi dokumen terbit, dan lokasi arsip agar proses dapat dilanjutkan dengan aman dan dokumen bisa ditemukan kembali.
- **Perilaku finalisasi:** Catatan mahasiswa yang sudah final tidak dapat diubah secara tidak sengaja melalui website atau jalur lain. Mekanisme penguncian, pihak yang berwenang membuka kembali, dan alur koreksi harus dipastikan sebelum implementasi.
- **Kebijakan kelayakan:** Gunakan pedoman dan SK yang berlaku sebagai sumber kebijakan, dengan aturan dan penyesuaian angkatan sebagaimana diringkas di atas. Bandingkan dengan cuplikan script yang ada dan selesaikan perbedaan, termasuk aturan yang belum jelas atau belum tercantum, bersama pemilik kebijakan sebelum penerapan. Simpan versi aturan yang digunakan agar keputusan dapat ditelusuri.
- **Katalog dan peninjauan:** Muat jenis kegiatan dan bobot dari Tabel 1–5 pedoman yang berlaku; jangan memberikan nilai otomatis untuk kegiatan di luar katalog tanpa keputusan yang berwenang. Detail pengajuan dan bukti harus mendukung pemeriksaan aturan mata kuliah, MBKM, dan pengecualiannya.
- **Pelaksanaan semesteran:** Dukung pengajuan, permintaan revisi, verifikasi, laporan, dan persetujuan sesuai POB, dengan tanggal dan mekanisme yang telah dikonfirmasi. Penggantian Google Sheet dengan website tidak dengan sendirinya mengubah kebijakan akademik atau kewenangan persetujuan.
- **Perilaku email:** Memberikan petunjuk akses website kepada mahasiswa serta mengirim PDF individual kepada mahasiswa dan satu rekap mahasiswa bimbingan kepada setiap Dosen Wali per semester. Pratinjau/pengujian tidak boleh mengirim email produksi.
- **Notifikasi peristiwa:** Mengirim email kepada penerima yang relevan saat ada bukti baru/tertunda atau kegagalan yang memerlukan tindakan (Admin), keputusan bukti/perbaikan atau PDF tersedia (mahasiswa), dan perubahan status mahasiswa bimbingan (Dosen Wali). Pengelola dan stakeholder non-operasional menerima ringkasan agregat berkala; frekuensi dan metriknya perlu dikonfirmasi pemilik produk. Proses yang dilanjutkan tidak boleh mengirim notifikasi duplikat.
- **Dashboard berbasis peran:** Dashboard Admin memuat rincian operasional tingkat angkatan; dashboard Dosen Wali hanya memuat mahasiswa bimbingannya; dashboard pengelola fakultas/program menampilkan data agregat per program studi dan angkatan; dashboard stakeholder non-operasional hanya menampilkan data agregat yang tidak mengidentifikasi mahasiswa. Mahasiswa tetap memiliki tampilan progres individual yang sudah ditetapkan, bukan dashboard analitik lintas mahasiswa.
- **Batas akses stakeholder:** Mahasiswa hanya boleh mengakses catatannya sendiri; data rincian mahasiswa juga tersedia kepada Admin yang berwenang dan Dosen Wali untuk mahasiswa bimbingannya. Stakeholder non-operasional tidak boleh melihat identitas atau rincian individual. Mekanisme autentikasi/publikasi dan daftar metrik agregat yang diizinkan harus ditetapkan sebelum akses diberikan, terutama untuk masyarakat atau mitra eksternal.
- **Penanganan pengecualian:** Operasi massal harus menjelaskan data yang berhasil, gagal, atau dilewati dan tidak boleh membuat pekerjaan ganda saat dilanjutkan.
- **Dukungan presentasi:** Membuat presentasi berbahasa Indonesia berdasarkan narasi produk ini, dengan cakupan konteks proyek, pemangku kepentingan, alur kerja, arsitektur, kemampuan inti, tata kelola dan risiko, ukuran keberhasilan, penerapan, anggaran, serta keputusan yang diperlukan.

## Keputusan Pengujian

- **Seam utama:** Menguji satu siklus angkatan secara menyeluruh, mulai dari daftar dan akses mahasiswa hingga login dan pengisian kegiatan melalui website, status bukti dan pemantauan, finalisasi, penerbitan PDF individual, rekap Dosen Wali, dan penemuan kembali dokumen di arsip.
- **Kriteria pengujian:** Memeriksa hasil yang terlihat oleh pengguna—nilai data, perilaku akses, isi dokumen, penerima email, lokasi arsip, dan kemampuan melanjutkan proses—bukan pemanggilan helper internal atau struktur implementasi.
- **Keamanan pengujian:** Menggunakan angkatan khusus pengujian, akun mahasiswa/Dosen Wali uji, serta template nonproduksi atau fixture yang setara. Pengujian tidak boleh mengirim data mahasiswa nyata atau email produksi.
- **Skenario terarah dalam seam utama:**
  - Data mahasiswa yang valid menghasilkan tepat satu catatan EAC dengan identitas dan status akses yang benar, tanpa membuat atau mengirim workbook mahasiswa.
  - Data daftar yang kosong atau tidak valid dilaporkan tanpa menghasilkan status sukses yang menyesatkan.
  - Mahasiswa yang berwenang dapat login, mengisi kegiatan dan mengirim bukti melalui website, lalu melihat data dan progresnya kembali setelah login ulang.
  - Mahasiswa tidak dapat melihat atau mengubah catatan mahasiswa lain; akses tanpa autentikasi ditolak.
  - Bukti berstatus valid, ditolak, dan tertunda menghasilkan pemantauan serta kelayakan yang sesuai.
  - Batas total angkatan 2021–2024 dan syarat total serta minimum tiap pilar angkatan 2025 sesuai pedoman; kekurangan satu poin atau satu pilar tidak dinyatakan memenuhi syarat. Aturan yang belum ditetapkan tidak menghasilkan status memenuhi syarat otomatis.
  - Pengajuan dengan bukti yang perlu dilengkapi dapat direvisi dan ditinjau ulang; bukti dan status yang disetujui tercatat pada kegiatan yang tepat.
  - Katalog dan bobot sesuai Tabel 1–5; pengajuan di luar katalog tidak otomatis memperoleh poin dan kasus MBKM atau pilar ganda ditandai untuk pemeriksaan sesuai kebijakan.
  - Laporan semesteran disiapkan untuk verifikasi dan persetujuan Deputi Dekan; hanya pihak berwenang dapat mengakses rincian dan melakukan persetujuan.
  - Finalisasi menerapkan kebijakan akses yang telah dipastikan dan mencegah perubahan catatan final yang tidak diizinkan melalui website maupun jalur penyimpanan.
  - Pratinjau PDF tidak mengirim email; PDF terbit memuat mahasiswa, kegiatan valid, total, dan nomor unik yang benar.
  - Proses massal dapat dilanjutkan tanpa menggandakan pekerjaan yang telah selesai.
  - Setiap Dosen Wali menerima satu rekap per semester yang hanya berisi seluruh mahasiswa bimbingannya dengan status terbaru; rekap terkirim kepada penerima yang dituju dan tersimpan di arsip.
  - Data aktivitas dan prestasi yang telah dihimpun dapat disediakan bagi program studi untuk akreditasi dan promosi sesuai hak akses serta kebijakan privasi.
  - Dashboard Admin menampilkan rincian operasional yang sesuai; dashboard Dosen Wali hanya memuat mahasiswa bimbingannya; dashboard pengelola dan stakeholder non-operasional hanya menampilkan agregat tanpa identitas mahasiswa.
  - Notifikasi untuk pengajuan bukti, keputusan/perbaikan, kegagalan proses, perubahan status bimbingan, dan ketersediaan PDF terkirim kepada penerima yang tepat; proses yang dilanjutkan tidak menggandakan notifikasi.
  - Pengguna tanpa peran atau penugasan yang sesuai tidak dapat melihat rincian mahasiswa; dashboard agregat tidak mengungkap identitas melalui data maupun drill-down.
- **Prior art:** Tidak ditemukan rangkaian pengujian otomatis atau test harness dalam berkas proyek yang diberikan. Fungsi pratinjau PDF saat ini berguna untuk operasi manual, tetapi tidak mencakup siklus kerja atau memeriksa hasil eksternalnya. Karena itu diperlukan lingkungan uji website dan layanan pendukung yang terpisah dari produksi.

## Di Luar Cakupan

- Mengubah rubrik EAC, nilai poin, kebijakan kelayakan, atau ambang per angkatan tanpa persetujuan pemilik kebijakan.
- Mengganti keseluruhan Google Workspace atau membangun LMS, ERP, maupun aplikasi seluler; pemilihan penyimpanan data dan integrasi pendukung website masih perlu diputuskan.
- Menyetujui bukti secara otomatis atau menggantikan peran Admin dalam pemeriksaan.
- Memigrasikan data historis mahasiswa atau mengubah proses tata kelola akademik.
- Mengirim data mahasiswa nyata selama pengembangan, demonstrasi, atau pengujian otomatis.
- Membangun aplikasi interaktif atau prototipe terpisah hanya untuk mendukung presentasi.

## Catatan Lanjutan

- Nama website yang digunakan dalam PRD adalah “EACcelerate sistem”.
- Proposal menyebut pemangku kepentingan fakultas/program, dosen, mahasiswa, alumni, masyarakat, dan mitra. Pengguna operasional yang tercantum dalam panduan adalah Admin Prodi, mahasiswa, dan Dosen Wali.
- Penerapan bertahap mencakup finalisasi kebutuhan, pengujian fungsi inti, pilot pada **satu program studi yang mencakup seluruh angkatan aktif**, lalu evaluasi dan penyempurnaan. Program studi pilot dan jadwalnya perlu ditetapkan sesuai kalender akademik.
- Proposal memperkirakan biaya awal Rp 0 dengan memanfaatkan Google Workspace yang tersedia. Perkiraan tersebut perlu ditinjau kembali untuk website, autentikasi, penyimpanan, operasional, dan layanan pendukung sebelum dijadikan anggaran.
- Panduan saat ini menggunakan tab angkatan aktif sebagai cakupan operasi. Website harus menampilkan program studi dan angkatan yang dipilih dengan jelas sebelum tindakan massal, terutama penyiapan akses, finalisasi, pemantauan, atau pengiriman email.
- Dasbor analitik dan notifikasi stakeholder non-mahasiswa perlu dibatasi berdasarkan peran. Daftar metrik agregat, frekuensi ringkasan, mekanisme akses stakeholder eksternal, dan pemilik persetujuan akses perlu dikonfirmasi sebelum penerapan; mahasiswa hanya melihat progres pribadi.
- Template spreadsheet sumber dan lingkungan pengujian khusus tidak termasuk dalam materi yang diberikan. Aturan perhitungan dan data yang sebelumnya terdapat dalam workbook perlu divalidasi agar dapat diterapkan pada website tanpa mengubah kebijakan EAC. Migrasi data historis tetap di luar cakupan.
- Konfirmasi bersama pemilik kebijakan: versi pedoman dan SK terbaru, penerapan SIAP/FYE pada penyesuaian angkatan 2025 dan angkatan berikutnya, ketentuan lintas pilar dan pengecualian MBKM, serta batas usia sertifikat dan jadwal POB per semester. Selaraskan juga tahapan Deputi Dekan, pengumuman, dan arsip DITMAWA dengan alur website.
- **Rancangan isi presentasi:** judul dan tujuan proyek; kondisi dan kendala proses saat ini; pengguna dan pemangku kepentingan; siklus EAC dari awal hingga arsip; solusi website dan integrasi pendukung; kemampuan dan keluaran utama; tata kelola, akses, dan risiko; manfaat dan ukuran keberhasilan; rencana penerapan dan anggaran; keputusan serta langkah berikutnya.
- **Status publikasi:** Draf ini belum diterbitkan ke issue tracker. Konfigurasi tracker proyek dan kosakata label `ready-for-agent` belum tersedia dalam konteks yang diberikan. Jalankan `/setup-matt-pocock-skills` untuk mengonfigurasikannya sebelum publikasi.
