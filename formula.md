# Definisi Formula Perhitungan dan Spesifikasi Template PDF

Dokumen ini menjelaskan formula perhitungan skor, normalisasi DISC, skala diagram kuadran DISC, serta aturan injeksi variabel ke template HTML untuk proses pembuatan laporan PDF peserta.

---

## 1. `final_score`

**Disimpan ke:** `db_results.final_score`

`final_score` merupakan perbandingan langsung antara jumlah soal kompetensi yang dijawab benar oleh peserta dan jumlah seluruh soal kompetensi yang diujikan (`is_scored = true`).

### Formula

\[
\text{final\_score} =
\left(
\frac{\text{Jumlah Pertanyaan Dijawab Benar oleh Peserta}}
{\text{Jumlah Pertanyaan dengan } \text{is\_scored} = \text{true}}
\right) \times 100
\]

### Komponen perhitungan

- **Pembilang:** `COUNT(*)` dari `db_participants_answer` dengan ketentuan:
  - `is_true = true`;
  - soal terkait memiliki `db_question.is_scored = true`.
- **Penyebut:** `COUNT(*)` dari `db_question` yang aktif dalam sesi tes dengan `is_scored = true`.

### Status kelulusan

**Disimpan pada:** `db_results.status_result`

Kolom `status_result` dibuat sebagai generated column di PostgreSQL dengan ketentuan:

| Kondisi | Status |
|---|---|
| `final_score >= 75` | `lulus` |
| `final_score < 75` | `gagal` |

---

## 2. `subcat_score`

**Disimpan ke:** `db_analizes.score_point` dengan `subcat_id` terisi.

Perhitungan dilakukan untuk setiap `subcat_id`, berdasarkan jenis soal pada sub-kategori tersebut.

### 2.1. Sub-kategori kompetensi

**Kondisi:** `db_question.is_scored = true`

Nilai dihitung dari rasio total bobot `subcat_value` jawaban benar peserta terhadap total bobot `subcat_value` seluruh kunci jawaban benar pada sub-kategori tersebut.

\[
\text{subcat\_score} =
\left(
\frac{
\text{Total Poin } \text{subcat\_value} \text{ Jawaban Benar Peserta}
}{
\text{Total Poin } \text{subcat\_value} \text{ Kunci Jawaban Benar}
}
\right) \times 100
\]

Ketentuan:

- Jawaban peserta yang dihitung adalah jawaban dengan `db_participants_answer.is_true = true`.
- Kunci jawaban yang menjadi pembanding adalah jawaban dengan `db_answer.is_true = true`.
- Bobot yang dijumlahkan adalah `subcat_value` untuk sub-kategori terkait.

### 2.2. Sub-kategori kepribadian dan sumbu DISC

**Kondisi:** `db_question.is_scored = false`

Tidak terdapat kunci jawaban benar atau salah. Seluruh opsi menggunakan `is_true = false`.

Perhitungan membandingkan total bobot `subcat_value` dari opsi yang dipilih peserta terhadap total bobot maksimal yang mungkin diraih pada setiap soal dalam sub-kategori tersebut.

\[
\text{subcat\_score} =
\left(
\frac{
\text{Total Poin } \text{subcat\_value} \text{ Pilihan Peserta}
}{
\text{Total Poin } \text{subcat\_value} \text{ Maksimal Soal}
}
\right) \times 100
\]

---

## 3. `category_score`

**Disimpan ke:** `db_analizes.score_point` dengan `category_id` terisi.

`category_score` merupakan nilai rata-rata dari seluruh `subcat_score` yang berada di bawah `category_id` yang sama, berdasarkan relasi `db_subcat.category_id`.

Perhitungan ini hanya berlaku untuk **kategori kompetensi** (`is_scored = true`).

### Formula

\[
\text{category\_score} =
\frac{
\sum \text{subcat\_score dalam Kategori Tersebut}
}{
\text{Banyaknya Sub-Kategori dalam Kategori Tersebut}
}
\]

---

## 4. Perhitungan Skor DISC

**Disimpan ke:** `db_disc`

Nilai masing-masing dimensi DISC (`dominance`, `influence`, `steadiness`, dan `conscientiousness`) dibentuk dari penggabungan dua `subcat_score` sumbu pembentuknya yang berasal dari soal `is_scored = false`.

Keempat nilai mentah tersebut kemudian dinormalisasi terhadap total keseluruhan agar jumlah persentase akhirnya tepat **100,00**.

### 4.1. Kombinasi nilai mentah setiap dimensi

\[
D_{\text{raw}} =
\text{subcat\_score}(\text{Ekstrovert}) +
\text{subcat\_score}(\text{Task Oriented})
\]

\[
I_{\text{raw}} =
\text{subcat\_score}(\text{Ekstrovert}) +
\text{subcat\_score}(\text{People Oriented})
\]

\[
S_{\text{raw}} =
\text{subcat\_score}(\text{Introvert}) +
\text{subcat\_score}(\text{People Oriented})
\]

\[
C_{\text{raw}} =
\text{subcat\_score}(\text{Introvert}) +
\text{subcat\_score}(\text{Task Oriented})
\]

### 4.2. Formula persentase akhir

Untuk setiap dimensi \(X\):

\[
\text{DISC}_X =
\left(
\frac{X_{\text{raw}}}
{D_{\text{raw}} + I_{\text{raw}} + S_{\text{raw}} + C_{\text{raw}}}
\right) \times 100
\]

Keterangan:

- \(D\) = Dominance
- \(I\) = Influence
- \(S\) = Steadiness
- \(C\) = Conscientiousness

### 4.3. Penyesuaian pembulatan

Tabel `db_disc` memiliki constraint:

```sql
CHECK (
  dominance + influence + steadiness + conscientiousness = 100.00
)
```

Agar transaksi database tidak gagal akibat pembulatan:

1. Bulatkan keempat nilai DISC menjadi dua angka di belakang koma.
2. Hitung selisih antara `100.00` dan jumlah keempat nilai setelah pembulatan.
3. Tambahkan selisih pembulatan tersebut ke dimensi dengan nilai terbesar.

Dengan demikian, jumlah akhir keempat dimensi tetap tepat `100.00`.

---

## 5. Skala Diagram Kuadran DISC untuk Template PDF

Diagram DISC pada template HTML menggunakan kotak Cartesian empat kuadran. Lebar atau tinggi maksimal setiap kuadran adalah 50% dari kotak induk.

Nilai `width` dan `height` blok warna menggunakan skala maksimal **45%**, sehingga masih tersedia ruang di tepi kotak.

### Formula

Tentukan nilai maksimum dari keempat dimensi:

\[
M = \max(D, I, S, C)
\]

Kemudian hitung ukuran setiap sisi:

\[
\text{disc\_left\_pct} =
\frac{\max(D, C)}{M} \times 45
\]

\[
\text{disc\_right\_pct} =
\frac{\max(I, S)}{M} \times 45
\]

\[
\text{disc\_top\_pct} =
\frac{\max(D, I)}{M} \times 45
\]

\[
\text{disc\_bottom\_pct} =
\frac{\max(C, S)}{M} \times 45
\]

---

## 6. Aturan Injeksi Variabel ke Template HTML

Template `db_pdf_template.html_template` menggunakan placeholder datar `{{nama_variabel}}`, bukan blok Handlebars. Placeholder yang belum dipetakan menyebabkan proses pembuatan PDF gagal agar laporan tidak terbit dengan data kosong.

### 6.1. Identitas dan hasil tes

| Variabel | Keterangan |
|---|---|
| `{{participant_id}}` | ID peserta |
| `{{nama_lengkap}}` | Nama lengkap peserta |
| `{{nik_ktp}}` | NIK peserta |
| `{{completed_at}}` | Waktu tes selesai, diformat ke zona waktu Jakarta |
| `{{final_score}}` | Nilai akhir dengan dua angka desimal |
| `{{status_class}}` | Kelas CSS `pass` atau `fail` |
| `{{status_result}}` | Label status `LULUS` atau `GAGAL` |

### 6.2. Grafik kompetensi

| Variabel | Keterangan |
|---|---|
| `{{SUBCATEGORY_CHART_ROWS}}` | Baris HTML sub-kategori kompetensi dari skor `db_analizes`, dikelompokkan berdasarkan ID dan nama sub-kategori dari database |
| `{{CATEGORY_CHART_COLUMNS}}` | Kolom HTML kategori dari skor `db_analizes`, dikelompokkan berdasarkan ID dan nama kategori dari database |

Jumlah kategori dan sub-kategori tidak ditetapkan di backend; data dirakit berdasarkan isi `db_category`, `db_subcat`, dan `db_analizes`.

### 6.3. Diagram dan skor DISC

| Variabel | Keterangan |
|---|---|
| `{{dominance}}` | Persentase Dominance |
| `{{influence}}` | Persentase Influence |
| `{{steadiness}}` | Persentase Steadiness |
| `{{conscientiousness}}` | Persentase Conscientiousness |
| `{{disc_left_pct}}` | Ukuran sisi kiri berdasarkan D/C, skala maksimum 45% |
| `{{disc_right_pct}}` | Ukuran sisi kanan berdasarkan I/S, skala maksimum 45% |
| `{{disc_top_pct}}` | Ukuran sisi atas berdasarkan D/I, skala maksimum 45% |
| `{{disc_bottom_pct}}` | Ukuran sisi bawah berdasarkan C/S, skala maksimum 45% |

Template bawaan saat ini menampilkan empat nilai DISC dalam kartu tetap; variabel ukuran tersedia untuk template khusus.

### 6.4. Narasi hasil analisis AI

| Variabel | Keterangan |
|---|---|
| `{{ai_disc_summary}}` | Ringkasan profil DISC |
| `{{ai_disc_pros_html}}` | Daftar HTML poin sisi positif profil DISC |
| `{{ai_disc_cons_html}}` | Daftar HTML poin area perhatian DISC |
| `{{ai_strength_text}}`, `{{ai_strength_tagline}}` | Uraian dan tagline kelebihan |
| `{{ai_weakness_text}}`, `{{ai_weakness_tagline}}` | Uraian dan tagline area pengembangan |
| `{{ai_development_text}}`, `{{ai_development_tagline}}` | Saran pengembangan dan tagline |

Teks di-escape sebelum dimasukkan ke HTML. Hanya fragmen grafik dan daftar HTML yang dirakit backend yang dimasukkan sebagai HTML.

### 6.5. Aset dan metadata

| Variabel | Keterangan |
|---|---|
| `{{logo_perusahaan}}` | URL logo perusahaan |
| `{{verification_url}}` | URL halaman verifikasi dokumen |
| `{{verification_link}}` | URL verifikasi yang menyertakan token |
| `{{verification_code}}` | Token verifikasi |
| `{{created_at}}` | Tanggal lokal saat PDF dibuat |

CSS disimpan di `db_pdf_template.css_template` dan disisipkan di elemen `<style>` terpisah; CSS bukan placeholder HTML. Template bawaan menampilkan kode/link verifikasi, bukan gambar QR.

---

## 7. Sumber Data dan Alur Perhitungan Backend

1. Backend memvalidasi jawaban terhadap soal berstatus `PUBLISHED` dan menghitung `final_score` dari jumlah jawaban kompetensi benar dibagi jumlah soal kompetensi terbit.
2. Pada transaksi penyelesaian yang sama, backend menghitung dan menyimpan skor sub-kategori ke `db_analizes`:
   - Sub-kategori selain empat sumbu DISC memakai soal `is_scored = true` dan bobot `db_answer_value.subcat_value` dari kunci jawaban benar.
   - Empat sub-kategori sumbu DISC memakai soal `is_scored = false`; pembagi adalah jumlah bobot opsi maksimum per soal.
3. Skor kategori kompetensi adalah rata-rata skor sub-kategori kompetensi pada kategori yang sama. Baris kategori dan sub-kategori dibedakan oleh `category_id`/`subcat_id` sesuai constraint `db_analizes`.
4. Empat sumbu DISC dibaca berdasarkan nama sub-kategori `Ekstrovert`, `Introvert`, `Task Oriented`, dan `People Oriented`. Skor tersimpan ke `db_disc` setelah normalisasi dan koreksi pembulatan pada bagian 4. Jika total mentah nol, backend tidak membuat profil DISC palsu.
5. Setelah tes selesai, endpoint laporan membaca agregat terbaru dari `db_analizes` dan `db_disc`, lalu membangun grafik dan narasi. `db_results.status_result` tetap dihitung oleh generated column PostgreSQL.
6. Nilai akhir dan tautan/hash PDF disimpan di `db_results` setelah upload PDF berhasil.
7. Endpoint GET template hanya membaca database (menggunakan template bawaan bila baris belum ada); perubahan template dilakukan melalui PUT yang memerlukan sesi admin.
8. Agregat untuk tes selesai yang sudah ada sebelum perbaikan ini telah di-backfill tanpa mengubah data jawaban peserta.

---

## 8. Konsistensi Formula dan Implementasi

| Area | Implementasi saat ini |
|---|---|
| Waktu tes | Placeholder bawaan adalah `{{completed_at}}`, bukan `{{tanggal_tes}}`. |
| Waktu PDF | Placeholder bawaan adalah `{{created_at}}`; nilainya waktu render, bukan waktu tersimpan dari `db_results`. |
| Grafik | Placeholder bawaan adalah `{{SUBCATEGORY_CHART_ROWS}}` dan `{{CATEGORY_CHART_COLUMNS}}`; kode sub-kategori/kategori berasal langsung dari database, bukan rentang tetap `SUB-01`–`SUB-10` atau `CAT-01`–`CAT-05`. |
| Ukuran diagram DISC | Backend menyediakan empat placeholder ukuran menggunakan skala 45%. Template bawaan saat ini tidak memakainya. |
| Aset verifikasi | Placeholder bawaan menggunakan `verification_url`, `verification_link`, dan `verification_code`; gambar QR tidak dibangkitkan. |

Jangan gunakan placeholder selain yang disediakan di bagian 6. Backend memeriksa placeholder yang belum tergantikan sebelum membuat dokumen PDF.

