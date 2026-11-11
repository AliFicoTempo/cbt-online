ALTER TABLE db_participants
  DROP CONSTRAINT IF EXISTS chk_participants_no_telp;

ALTER TABLE db_participants
  ADD CONSTRAINT chk_participants_no_telp
  CHECK (no_telp ~ '^62[0-9]{10,12}$');

ALTER TABLE db_participant_test
  ADD COLUMN IF NOT EXISTS final_score numeric(5, 2);

ALTER TABLE db_results
  ADD COLUMN IF NOT EXISTS status_result varchar(5)
  GENERATED ALWAYS AS (
    CASE WHEN final_score < 75 THEN 'gagal' ELSE 'lulus' END
  ) STORED;

CREATE TABLE IF NOT EXISTS db_pdf_template (
  template_id smallint PRIMARY KEY DEFAULT 1 CHECK (template_id = 1),
  html_template text NOT NULL,
  css_template text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO db_pdf_template (template_id, html_template, css_template)
VALUES (
  1,
  $html$
  <main class="result">
    <h1>Hasil Tes Online</h1>
    <p>Nama peserta: <strong>{{nama_lengkap}}</strong></p>
    <p>ID peserta: {{participant_id}}</p>
    <p>Tanggal lahir: {{tanggal_lahir}}</p>
    <p>Tanggal hasil: {{tanggal_hasil}}</p>
    <section class="score">
      <span>Nilai akhir</span>
      <strong>{{final_score}}</strong>
    </section>
  </main>
  $html$,
  $css$
  * { box-sizing: border-box; }
  body { margin: 0; padding: 48px; color: #111; font: 16px Arial, sans-serif; }
  .result { min-height: 1000px; padding: 48px; border: 3px solid #111; }
  h1 { margin: 0 0 36px; font-size: 30px; text-transform: uppercase; }
  p { margin: 18px 0; }
  .score { display: flex; justify-content: space-between; margin-top: 60px; padding: 24px; border: 2px solid #111; font-size: 24px; }
  $css$
)
ON CONFLICT (template_id) DO NOTHING;
