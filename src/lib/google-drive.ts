import { randomUUID } from 'node:crypto';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_DRIVE_API = 'https://www.googleapis.com/drive/v3';
const GOOGLE_DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const GOOGLE_FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GoogleDriveFile {
  id: string;
  name?: string;
  webViewLink?: string;
}

function getGoogleEnvironment() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  if (!clientId || !clientSecret || !refreshToken || !rootFolderId) {
    throw new Error(
      'Konfigurasi Google Drive belum lengkap. Periksa GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, dan GOOGLE_DRIVE_ROOT_FOLDER_ID.'
    );
  }
  return { clientId, clientSecret, refreshToken, rootFolderId };
}

export async function getGoogleDriveAccessToken(): Promise<string> {
  const { clientId, clientSecret, refreshToken } = getGoogleEnvironment();
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    cache: 'no-store',
  });
  const token = (await response.json()) as GoogleTokenResponse;
  if (!response.ok || !token.access_token) {
    throw new Error(
      `Gagal memperbarui akses Google Drive: ${token.error_description || token.error || response.statusText}`
    );
  }
  return token.access_token;
}

async function findOrCreateFolder(
  accessToken: string,
  name: string,
  parentId: string
): Promise<string> {
  const escapedName = name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const query = `'${parentId}' in parents and name = '${escapedName}' and mimeType = '${GOOGLE_FOLDER_MIME_TYPE}' and trashed = false`;
  const searchUrl = new URL(`${GOOGLE_DRIVE_API}/files`);
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('pageSize', '10');
  searchUrl.searchParams.set('fields', 'files(id,name)');
  const searchResponse = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  const searchData = (await searchResponse.json()) as { files?: GoogleDriveFile[]; error?: { message?: string } };
  if (!searchResponse.ok) {
    throw new Error(searchData.error?.message || 'Gagal mencari folder Google Drive.');
  }
  if (searchData.files?.[0]?.id) return searchData.files[0].id;

  const createResponse = await fetch(`${GOOGLE_DRIVE_API}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: GOOGLE_FOLDER_MIME_TYPE,
      parents: [parentId],
    }),
    cache: 'no-store',
  });
  const created = (await createResponse.json()) as GoogleDriveFile & { error?: { message?: string } };
  if (!createResponse.ok || !created.id) {
    throw new Error(created.error?.message || 'Gagal membuat folder Google Drive.');
  }
  return created.id;
}

export async function uploadResultPdf(
  participantId: string,
  pdfBuffer: Buffer
): Promise<{ fileId: string; webViewLink: string }> {
  const { rootFolderId } = getGoogleEnvironment();
  const accessToken = await getGoogleDriveAccessToken();
  const year = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
  }).format(new Date());
  const month = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    month: 'long',
  }).format(new Date());

  const yearFolderId = await findOrCreateFolder(accessToken, year, rootFolderId);
  const monthFolderId = await findOrCreateFolder(accessToken, month, yearFolderId);

  const boundary = `cbt_online_${randomUUID()}`;
  const metadata = JSON.stringify({
    name: `HASIL-TEST-${participantId}.pdf`,
    mimeType: 'application/pdf',
    parents: [monthFolderId],
  });
  const delimiter = Buffer.from(`--${boundary}\r\n`);
  const metadataPart = Buffer.from(
    `Content-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`
  );
  const closing = Buffer.from(`\r\n--${boundary}--`);
  const multipartBody = Buffer.concat([delimiter, metadataPart, pdfBuffer, closing]);

  const uploadUrl = new URL(`${GOOGLE_DRIVE_UPLOAD_API}/files`);
  uploadUrl.searchParams.set('uploadType', 'multipart');
  uploadUrl.searchParams.set('fields', 'id,name,webViewLink,mimeType');
  const uploadResponse = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
    cache: 'no-store',
  });
  const uploaded = (await uploadResponse.json()) as GoogleDriveFile & { error?: { message?: string } };
  if (!uploadResponse.ok || !uploaded.id || !uploaded.webViewLink) {
    throw new Error(uploaded.error?.message || 'Google Drive tidak mengembalikan ID file dan webViewLink.');
  }

  return { fileId: uploaded.id, webViewLink: uploaded.webViewLink };
}

export async function createGoogleDriveRootFolder(accessToken: string): Promise<string> {
  const response = await fetch(`${GOOGLE_DRIVE_API}/files?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'CBT Online - Hasil Test',
      mimeType: GOOGLE_FOLDER_MIME_TYPE,
    }),
    cache: 'no-store',
  });
  const result = (await response.json()) as GoogleDriveFile & { error?: { message?: string } };
  if (!response.ok || !result.id) {
    throw new Error(result.error?.message || 'Gagal membuat folder utama Google Drive.');
  }
  return result.id;
}
