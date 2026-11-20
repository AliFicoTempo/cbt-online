export const LEGACY_DEFAULT_PDF_HTML_TEMPLATE = `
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
`;

export const LEGACY_DEFAULT_PDF_CSS_TEMPLATE = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 48px; color: #111; font: 16px Arial, sans-serif; }
  .result { min-height: 1000px; padding: 48px; border: 3px solid #111; }
  h1 { margin: 0 0 36px; font-size: 30px; text-transform: uppercase; }
  p { margin: 18px 0; }
  .score { display: flex; justify-content: space-between; margin-top: 60px; padding: 24px; border: 2px solid #111; font-size: 24px; }
`;

export const DEFAULT_PDF_HTML_TEMPLATE = `
  <main class="pdf-report">
    <header class="pdf-report__header">
      <h1>TES KOMPETENSI DASAR DRIVER</h1>
      {{participant_header}}
      <div class="pdf-report__summary">
        <div><span>Tanggal hasil</span><strong>{{tanggal_hasil}}</strong></div>
        <div><span>Nilai akhir</span><strong>{{final_score}}</strong></div>
        <div><span>Status</span><strong>{{status_result}}</strong></div>
      </div>
    </header>
    {{questionnaire}}
  </main>
`;

export const DEFAULT_PDF_CSS_TEMPLATE = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; color: #111; font: 10px Arial, sans-serif; }
  .pdf-report { width: 100%; padding: 26px; }
  .pdf-report__header { margin-bottom: 8px; padding: 8px; border: 2px solid #111; break-inside: avoid; }
  .pdf-report__header h1 { margin: 0 0 7px; text-align: center; font-size: 15px; }
  .pdf-participant { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 14px; padding: 6px 8px; border: 1px solid #777; }
  .pdf-participant__item { display: grid; grid-template-columns: 82px 8px minmax(0, 1fr); gap: 3px; min-width: 0; }
  .pdf-participant__label { font-weight: 700; text-transform: uppercase; }
  .pdf-participant__value { overflow-wrap: anywhere; }
  .pdf-report__summary { display: grid; grid-template-columns: 1fr 1fr 1fr; margin-top: 6px; border: 1px solid #777; }
  .pdf-report__summary div { display: flex; justify-content: space-between; gap: 8px; padding: 4px 7px; border-right: 1px solid #aaa; }
  .pdf-report__summary div:last-child { border-right: 0; }
  .pdf-report__summary strong { font-size: 11px; text-transform: uppercase; }
  .pdf-questionnaire { border: 2px solid #111; }
  .pdf-question-columns { column-count: 2; column-gap: 0; column-rule: 1px solid #777; }
  .pdf-type-section { break-inside: auto; padding: 0 6px 4px; }
  .pdf-type-heading { margin: 0 -6px 5px; padding: 3px 6px; background: #ffe600; font-size: 9px; font-weight: 700; text-transform: uppercase; break-after: avoid; }
  .pdf-type-heading--personality { background: #62f4e5; }
  .pdf-question { margin: 0 0 6px; padding: 0 0 4px; border-bottom: 1px solid #ccc; break-inside: avoid; }
  .pdf-question__prompt { display: flex; align-items: flex-start; gap: 4px; margin-bottom: 3px; font-weight: 700; line-height: 1.25; }
  .pdf-question__number { flex: 0 0 auto; }
  .pdf-question__text { white-space: pre-line; overflow-wrap: anywhere; }
  .pdf-question__image { display: block; max-width: 100%; max-height: 62px; margin: 2px auto 4px; object-fit: contain; }
  .pdf-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 4px; }
  .pdf-options--compact { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .pdf-option { display: flex; align-items: flex-start; gap: 4px; min-width: 0; padding: 2px; line-height: 1.2; overflow-wrap: anywhere; break-inside: avoid; }
  .pdf-option__checkbox { display: inline-flex; flex: 0 0 11px; width: 11px; height: 11px; align-items: center; justify-content: center; margin-top: 0; border: 1px solid #111; font-size: 9px; line-height: 1; }
  .pdf-option__label { min-width: 0; }
  .pdf-option__image { display: block; max-width: 55px; max-height: 42px; margin-top: 2px; object-fit: contain; }
  .pdf-option--correct { background: #ccebd0; }
  .pdf-option--selected-wrong { background: #f7d9de; }
  .pdf-option--selected-unscored { background: #cfe7ff; }
`;
