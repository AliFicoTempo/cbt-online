# CBT Online

Aplikasi tes online menggunakan Next.js, PostgreSQL Neon, dan Cloudinary untuk menyimpan PDF hasil.

## Konfigurasi

Salin `.env.example` ke `.env.local`, lalu isi:

- `DATABASE_URL`: connection string PostgreSQL Neon.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: kredensial Cloudinary.
- Kredensial login admin dibaca dari `db_admin`; `password_hash` harus berisi hash bcrypt.
- `ADMIN_SESSION_SECRET`: secret acak minimal 32 karakter untuk cookie sesi admin.

Jangan commit `.env.local` atau kredensial ke repository.

## Database

Pastikan tabel-tabel pada `db_schema.sql` sudah tersedia di Neon. Skema awal adalah dump PostgreSQL dan mungkin memerlukan penyesuaian role/schema bila dipakai untuk membuat database Neon baru.

Bank soal harus memiliki status `PUBLISHED` di `db_question`; hanya soal terbit beserta jawabannya yang disajikan dalam tes. Awalan enam digit NIK harus tersedia pada `db_area`.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Admin dapat melihat peserta, bank soal, dan mengedit HTML/CSS template PDF pada tab **Template PDF**. Template tersimpan pada tabel `db_pdf_template` di PostgreSQL. Placeholder mencakup data peserta dan nilai seperti `{{nama_lengkap}}`, `{{participant_id}}`, `{{tanggal_hasil}}`, `{{final_score}}`, `{{status_result}}`, serta blok `{{participant_header}}` dan `{{questionnaire}}`. PDF menampilkan data peserta, pertanyaan, seluruh opsi, centang jawaban peserta, serta pewarnaan kunci jawaban (hijau untuk benar, merah muda untuk jawaban salah yang dipilih, biru untuk opsi terpilih pada soal tanpa penilaian benar/salah). Setelah tes selesai, sistem mengunggah PDF ke folder Cloudinary `quiz-result`.

PDF dirender di browser agar layout HTML/CSS template dapat dipakai. Nilai akhir dihitung di server dari jawaban yang tersimpan; nilai final dan status hasil hanya disimpan di `db_results`. `db_participant_test` hanya menyimpan status dan waktu tes, sesuai `db_schema.sql`.
