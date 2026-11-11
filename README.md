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

Pastikan tabel-tabel pada `db_schema.sql` sudah tersedia di Neon, lalu jalankan `db_migration.sql`. Migration menambahkan validasi nomor telepon, kolom nilai tes final, dan template PDF awal. Skema awal adalah dump PostgreSQL dan mungkin memerlukan penyesuaian role/schema bila dipakai untuk membuat database Neon baru.

Bank soal harus memiliki status `PUBLISHED` di `db_question`; hanya soal terbit beserta jawabannya yang disajikan dalam tes. Awalan enam digit NIK harus tersedia pada `db_area`.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Admin dapat melihat peserta dan mengatur HTML/CSS template PDF pada tab **Template PDF**. Template mendukung placeholder `{{nama_lengkap}}`, `{{participant_id}}`, `{{tanggal_lahir}}`, `{{tanggal_hasil}}`, dan `{{final_score}}`. PDF dibuat otomatis setelah tes selesai dan diunggah ke folder Cloudinary `quiz-result`.

PDF dirender di browser agar layout HTML/CSS template dapat dipakai, sementara nilai akhir dihitung di server dari jawaban yang tersimpan di PostgreSQL.
