import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { asRows, getDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sql = getDatabase();
    const rows = asRows<{ html_template: string; css_template: string }>(await sql`
      SELECT html_template, css_template
      FROM db_pdf_template
      WHERE template_id = 1
      LIMIT 1
    `);
    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Template PDF belum tersedia. Jalankan db_migration.sql.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ success: true, data: rows[0] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memuat template PDF.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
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
    const rows = asRows<{ template_id: number }>(await sql`
      UPDATE db_pdf_template
      SET html_template = ${html_template},
          css_template = ${css_template},
          updated_at = CURRENT_TIMESTAMP
      WHERE template_id = 1
      RETURNING template_id
    `);
    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Template PDF belum tersedia. Jalankan db_migration.sql.' },
        { status: 503 }
      );
    }
    return NextResponse.json({ success: true, message: 'Template PDF berhasil disimpan.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal menyimpan template PDF.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
