# CBT Online

Aplikasi tes online menggunakan Next.js, PostgreSQL Neon, dan Google Drive untuk mengarsipkan PDF hasil.

## Konfigurasi

Salin `.env.example` ke `.env.local`, lalu isi:

- `DATABASE_URL`: connection string PostgreSQL Neon.
- `ADMIN_SESSION_SECRET`: secret acak minimal 32 karakter untuk sesi admin/peserta dan kode verifikasi PDF. Jangan mengganti secret ini setelah dokumen diterbitkan, karena kode verifikasi pada PDF lama akan tidak valid.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`: kredensial dan folder arsip Google Drive.
- Kredensial login admin dibaca dari `db_admin`; `password_hash` harus berisi hash bcrypt.

Jangan commit `.env.local` atau kredensial ke repository.

## Database

Pastikan tabel-tabel pada `db_schema.sql` sudah tersedia di Neon. Skema awal adalah dump PostgreSQL dan mungkin memerlukan penyesuaian role/schema bila dipakai untuk membuat database Neon baru.

Bank soal harus memiliki status `PUBLISHED` di `db_question`; hanya soal terbit beserta jawabannya yang disajikan dalam tes. Awalan enam digit NIK harus tersedia pada `db_area`.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Admin dapat melihat peserta, bank soal, dan mengedit HTML/CSS template PDF pada tab **Template PDF**. Template laporan A4 tersimpan pada tabel `db_pdf_template`. Setelah tes selesai, aplikasi membuat laporan hasil akhir dua halaman A4, mengunggah PDF ke Google Drive, lalu menyimpan tautan serta SHA-256 di `db_results`.

PDF dirender di browser agar layout HTML/CSS template dapat dipakai. Saat pendaftaran, server menerbitkan cookie sesi peserta `HttpOnly` selama 8 jam; endpoint nilai, laporan, submit jawaban, dan upload PDF memerlukan sesi ini. Nilai akhir dihitung di server dari jawaban yang tersimpan; nilai final dan status hasil hanya disimpan di `db_results`. `db_participant_test` hanya menyimpan status dan waktu tes, sesuai `db_schema.sql`.


## Laporan Hasil Tes PDF (A4)

Template HTML dan CSS hanya disimpan di tabel `db_pdf_template` dan dikelola melalui tab **Template PDF** pada halaman admin. Tidak ada salinan template aktif yang dibaca dari backend; file HTML/CSS template disiapkan terpisah untuk diimpor melalui editor admin. Placeholder grafik kategori/subkategori diisi dari `db_analizes`, sedangkan profil DISC dibaca dari `db_disc`.

Agar bagian analisis AI terisi, isi `GEMINI_API_KEY` dan `OPENROUTER_API_KEY` pada environment Vercel/local. Google Gemini menjadi provider utama (default `gemini-2.5-flash`) dan OpenRouter menjadi fallback otomatis jika Gemini gagal atau responsnya tidak lolos validasi. Model dapat diganti melalui `GEMINI_MODEL` dan `OPENROUTER_MODEL`; model fallback opsional melalui `GEMINI_FALLBACK_MODEL` dan `OPENROUTER_FALLBACK_MODEL` (default fallback OpenRouter `openai/gpt-4o-mini`). AI hanya menerima persentase agregat kategori, subkategori, dan DISC; nama, NIK, kontak, final score, serta status lulus/gagal tidak dikirim ke provider AI. Backend tetap menghitung final score dan menentukan status hasil. Setelah PDF final tersimpan di Google Drive, unduhan berikutnya menggunakan PDF yang sama sehingga analisis AI tidak dibuat ulang. Jika kedua API key belum disetel atau analisis tidak tersedia, PDF tetap dapat dibuat dengan keterangan analisis tidak tersedia.

PDF dirender menjadi dua halaman A4 tanpa mengecilkan seluruh isi secara otomatis: halaman pertama memuat identitas, kompetensi, dan diagram DISC; halaman kedua memuat interpretasi serta rekomendasi AI. Setiap bagian narasi AI divalidasi 300–450 karakter dan disusun sebagai poin-poin. Setelah diunggah ke Google Drive, backend menghitung SHA-256 dari byte PDF final dan menyimpannya pada `db_results.pdf_hash`. Halaman `/verify/USR-xxxxxx` dapat digunakan untuk membandingkan file PDF dengan hash resmi tersebut. Halaman verifikasi membutuhkan kode 32 karakter yang tercetak pada laporan dan file PDF yang akan diperiksa; data pribadi peserta dan hash resmi tidak ditampilkan pada halaman publik. Kode dibuat dengan HMAC menggunakan `ADMIN_SESSION_SECRET`.

**Catatan data:** project saat ini belum memiliki proses yang mengisi `db_analizes` dan `db_disc`. Laporan membaca kedua tabel tersebut apa adanya; grafik/profil akan muncul setelah tabel tersebut diisi oleh proses kalkulasi asesmen. Formula kalkulasi kompetensi dan DISC tidak diubah atau ditebak dalam implementasi ini. QR Code pada halaman kedua membuka halaman verifikasi; pengguna memasukkan kode HMAC yang tercetak dan memilih file PDF. Token tidak dikirim ke penyedia QR pihak ketiga. Kode HMAC yang tercetak bukan SHA-256 PDF. SHA-256 dihitung setelah PDF final terbentuk dan disimpan di `db_results.pdf_hash`; halaman verifikasi membandingkan file yang diunggah dengan hash tersebut. QR dibuat melalui endpoint server `/api/qr` yang mengambil gambar dari layanan QuickChart.

File sumber template yang siap diimpor ke editor admin disertakan pada folder `template-db-import/`. File tersebut bukan template backend aktif; setelah disimpan melalui tab **Template PDF**, HTML/CSS tetap dikelola di tabel `db_pdf_template`.

## Environment AI

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=

OPENROUTER_API_KEY=
OPENROUTER_MODEL=
OPENROUTER_FALLBACK_MODEL=openai/gpt-4o-mini
```

Urutan provider bersifat tetap: Gemini terlebih dahulu, kemudian OpenRouter.
