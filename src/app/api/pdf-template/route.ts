import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { asRows, getDatabase } from '@/lib/db';
import {
  DEFAULT_PDF_CSS_TEMPLATE,
  DEFAULT_PDF_HTML_TEMPLATE,
  LEGACY_DEFAULT_PDF_CSS_TEMPLATE,
  LEGACY_DEFAULT_PDF_HTML_TEMPLATE,
} from '@/lib/pdf-template';

export const dynamic = 'force-dynamic';

interface PdfTemplate {
  html_template: string;
  css_template: string;
}

function normalizeTemplate(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export async function GET() {
  try {
    const sql = getDatabase();
    await sql`
      INSERT INTO db_pdf_template (template_id, html_template, css_template)
      VALUES (1, ${DEFAULT_PDF_HTML_TEMPLATE}, ${DEFAULT_PDF_CSS_TEMPLATE})
      ON CONFLICT (template_id) DO NOTHING
    `;
    const rows = asRows<PdfTemplate>(await sql`
      SELECT html_template, css_template
      FROM db_pdf_template
      WHERE template_id = 1
      LIMIT 1
    `);
    if (rows.length === 0) {
      throw new Error('Template PDF tidak ditemukan setelah inisialisasi.');
    }

    const template = rows[0];
    if (
      normalizeTemplate(template.html_template) === normalizeTemplate(LEGACY_DEFAULT_PDF_HTML_TEMPLATE) &&
      normalizeTemplate(template.css_template) === normalizeTemplate(LEGACY_DEFAULT_PDF_CSS_TEMPLATE)
    ) {
      await sql`
        UPDATE db_pdf_template
        SET html_template = ${DEFAULT_PDF_HTML_TEMPLATE},
            css_template = ${DEFAULT_PDF_CSS_TEMPLATE},
            updated_at = CURRENT_TIMESTAMP
        WHERE template_id = 1
      `;
      return NextResponse.json({
        success: true,
        data: { html_template: DEFAULT_PDF_HTML_TEMPLATE, css_template: DEFAULT_PDF_CSS_TEMPLATE },
      });
    }

    return NextResponse.json({ success: true, data: template });
  } catch (error: unknown) {
    console.error('Gagal memuat template PDF:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal memuat template PDF dari database.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ success: false, error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { html_template, css_template } = body;
    if (
      typeof html_template !== 'string' ||
      typeof css_template !== 'string' ||
      html_template.trim() === '' ||
      html_template.length > 50_000 ||
      css_template.length > 50_000 ||
      /<\s*script\b|<\s*iframe\b|<\s*object\b|<\s*embed\b|javascript\s*:/i.test(html_template)
    ) {
      return NextResponse.json(
        { success: false, error: 'Template tidak valid atau melebihi batas 50 KB.' },
        { status: 400 }
      );
    }

    const sql = getDatabase();
    await sql`
      INSERT INTO db_pdf_template (template_id, html_template, css_template, updated_at)
      VALUES (1, ${html_template}, ${css_template}, CURRENT_TIMESTAMP)
      ON CONFLICT (template_id) DO UPDATE
      SET html_template = EXCLUDED.html_template,
          css_template = EXCLUDED.css_template,
          updated_at = CURRENT_TIMESTAMP
    `;
    return NextResponse.json({ success: true, message: 'Template PDF berhasil disimpan.' });
  } catch (error: unknown) {
    console.error('Gagal menyimpan template PDF:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal menyimpan template PDF ke database.' },
      { status: 500 }
    );
  }
}
