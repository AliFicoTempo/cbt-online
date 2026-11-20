import { NextResponse } from 'next/server';
import { createGoogleDriveRootFolder } from '@/lib/google-drive';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATE_COOKIE = 'cbt_google_drive_oauth_state';

interface GoogleOAuthTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

function htmlPage(title: string, content: string, status = 200) {
  return new NextResponse(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>body{font-family:Arial,sans-serif;background:#f5f5f5;color:#111;margin:0;padding:32px}.card{max-width:760px;margin:30px auto;background:white;border:1px solid #ddd;border-radius:12px;padding:24px}h1{font-size:22px}p{line-height:1.55}label{display:block;font-weight:bold;margin:18px 0 6px}textarea{box-sizing:border-box;width:100%;min-height:82px;padding:10px;font:13px monospace;overflow-wrap:anywhere}code{overflow-wrap:anywhere}.warning{background:#fff4d6;padding:12px;border-radius:8px}</style></head><body><main class="card">${content}</main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
      },
    }
  );
}

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const googleError = requestUrl.searchParams.get('error');
  if (googleError) {
    return htmlPage('Koneksi Google Drive dibatalkan', `<h1>Koneksi Google Drive tidak selesai</h1><p>${escapeHtml(googleError)}</p><p>Kembali ke dashboard admin dan coba lagi.</p>`, 400);
  }

  const code = requestUrl.searchParams.get('code');
  const state = requestUrl.searchParams.get('state');
  const savedState = readCookie(request, STATE_COOKIE);
  if (!code || !state || !savedState || state !== savedState) {
    return htmlPage('Permintaan OAuth tidak valid', '<h1>Permintaan OAuth tidak valid</h1><p>State OAuth tidak cocok atau sudah kedaluwarsa. Ulangi koneksi dari dashboard admin.</p>', 400);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    return htmlPage('Konfigurasi belum lengkap', '<h1>Konfigurasi Google belum lengkap</h1><p>Periksa GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan GOOGLE_REDIRECT_URI di environment Vercel.</p>', 500);
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
    cache: 'no-store',
  });
  const token = (await tokenResponse.json()) as GoogleOAuthTokenResponse;
  if (!tokenResponse.ok || !token.access_token) {
    return htmlPage(
      'Gagal memperoleh token Google',
      `<h1>Gagal memperoleh token Google</h1><p>${escapeHtml(token.error_description || token.error || tokenResponse.statusText)}</p><p>Periksa kembali Client ID, Client Secret, dan Redirect URI.</p>`,
      502
    );
  }

  if (!token.refresh_token) {
    return htmlPage(
      'Refresh Token tidak diterbitkan',
      '<h1>Google tidak memberikan Refresh Token</h1><p>Cabut akses CBT Online dari pengaturan akun Google, lalu ulangi koneksi. Pastikan permintaan OAuth menggunakan access_type=offline dan prompt=consent.</p>',
      502
    );
  }

  try {
    const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || await createGoogleDriveRootFolder(token.access_token);
    const refreshToken = escapeHtml(token.refresh_token);
    const folderId = escapeHtml(rootFolderId);
    const response = htmlPage(
      'Google Drive berhasil terhubung',
      `<h1>Google Drive berhasil terhubung</h1><p>Folder utama penyimpanan hasil test sudah siap. Simpan kedua nilai berikut sebagai environment variables di .env.local untuk pengembangan lokal, dan di pengaturan environment deployment untuk production.</p><div class="warning"><strong>Rahasia:</strong> Refresh Token memberikan akses ke Google Drive sesuai izin aplikasi. Jangan bagikan token ini, jangan kirim melalui chat, dan jangan masukkan ke GitHub.</div><label for="refresh">GOOGLE_REFRESH_TOKEN</label><textarea id="refresh" readonly>${refreshToken}</textarea><label for="folder">GOOGLE_DRIVE_ROOT_FOLDER_ID</label><textarea id="folder" readonly>${folderId}</textarea><p>Setelah menyimpan nilai lokal, restart server. Untuk production, lakukan redeploy. Halaman ini jangan dibagikan atau disimpan sebagai screenshot.</p>`,
      200
    );
    response.cookies.set(STATE_COOKIE, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/google-drive/callback',
      maxAge: 0,
    });
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal menyiapkan folder Google Drive.';
    return htmlPage('Gagal menyiapkan folder', `<h1>OAuth berhasil, tetapi folder gagal disiapkan</h1><p>${escapeHtml(message)}</p><p>Ulangi koneksi setelah memeriksa izin Google Drive.</p>`, 502);
  }
}
