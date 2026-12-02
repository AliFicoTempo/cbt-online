import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const text = url.searchParams.get('text');
  if (!text || text.length > 2000) {
    return new NextResponse('Parameter QR tidak valid.', { status: 400 });
  }

  try {
    const qrUrl = new URL('https://quickchart.io/qr');
    qrUrl.searchParams.set('text', text);
    qrUrl.searchParams.set('size', '220');
    qrUrl.searchParams.set('margin', '2');
    qrUrl.searchParams.set('format', 'png');
    const response = await fetch(qrUrl, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`QR provider HTTP ${response.status}`);
    const image = await response.arrayBuffer();
    return new NextResponse(image, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[PDF_QR] Gagal membuat QR Code:', error);
    return new NextResponse('QR Code gagal dibuat.', { status: 502 });
  }
}
