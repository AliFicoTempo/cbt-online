# Google Drive setup for CBT Online

The application uploads completed result PDFs to a private folder in the Gmail account that authorizes the OAuth connection. It does not create public permissions.

## Required Vercel environment variables

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI=https://test-setra.vercel.app/api/google-drive/callback`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_DRIVE_ROOT_FOLDER_ID`

Keep all values server-side. Do not use the `NEXT_PUBLIC_` prefix and do not commit real values to Git.

## One-time connection flow

Before starting, open Google Auth Platform → Data Access and add this scope:

`https://www.googleapis.com/auth/drive.file`

Then follow these steps:

1. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` to Vercel. The redirect URI must exactly match the URI configured in Google Cloud Console.
2. Deploy the application.
3. Sign in to the CBT Online admin dashboard.
4. Open `https://test-setra.vercel.app/api/google-drive/connect` in the same browser session.
5. Authorize the Gmail account intended to own the PDFs.
6. The callback page displays `GOOGLE_REFRESH_TOKEN` and `GOOGLE_DRIVE_ROOT_FOLDER_ID` once. Copy them directly into Vercel Environment Variables. Never send either value in chat or commit it to Git.
7. Redeploy the application so the new environment variables are loaded.

The connect endpoint requires an active admin session. The Google callback validates the OAuth state using a short-lived, HttpOnly, SameSite=Lax cookie so the state check survives Google's top-level redirect.

## Storage behavior

The application creates this structure inside the configured root folder:

- `CBT Online - Hasil Test/`
  - `<year>/`
    - `<month>/`
      - `HASIL-TEST-USR-000001.pdf`

Files remain private in Google Drive. `db_results.pdf_link` stores the Drive `webViewLink`, and `db_results.pdf_hash` stores the SHA-256 hash of the exact PDF bytes uploaded.

## Important OAuth note

The Google OAuth consent screen can issue refresh tokens that expire while an External app remains in Testing. Before relying on this integration in production, complete the Google Auth Platform publishing/verification requirements that apply to the selected Drive scope. If Google reports `invalid_grant`, reconnect the account and replace the refresh token in Vercel.
