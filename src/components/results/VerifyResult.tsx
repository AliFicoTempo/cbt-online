'use client';

import { useState } from 'react';

interface VerifyResultProps {
  participantId: string;
  initialToken: string;
}

interface VerifyResponse {
  success: boolean;
  data?: {
    verified: boolean;
    message: string;
    actual_hash: string;
  };
  error?: string;
}

export default function VerifyResult({ participantId, initialToken }: VerifyResultProps) {
  const [file, setFile] = useState<File | null>(null);
  const [token, setToken] = useState(initialToken);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [verified, setVerified] = useState<boolean | null>(null);
  const [actualHash, setActualHash] = useState('');

  const handleVerify = async () => {
    if (!file || !/^[a-f0-9]{32}$/i.test(token) || loading) return;
    setLoading(true);
    setMessage('');
    setVerified(null);
    setActualHash('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('verification_token', token.trim());
      const response = await fetch(`/api/results/verify/${encodeURIComponent(participantId)}`, {
        method: 'POST',
        body: formData,
      });
      const result = await response.json() as VerifyResponse;
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.error || 'Verifikasi gagal dilakukan.');
      }
      setVerified(result.data.verified);
      setMessage(result.data.message);
      setActualHash(result.data.actual_hash);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Verifikasi gagal dilakukan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-blue-700">CBT Online · Document Verification</p>
        <h1 className="text-2xl font-black text-slate-900">Verifikasi Dokumen Hasil Tes</h1>
        <p className="text-sm text-slate-500">ID dokumen: <b>{participantId}</b></p>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="font-bold text-slate-900">Cocokkan file PDF</h2>
          <p className="text-sm text-slate-600">Masukkan kode verifikasi yang tercetak pada laporan dan pilih file PDF yang diperiksa. Sistem menghitung SHA-256 file dan membandingkannya dengan hash PDF resmi yang tersimpan.</p>
        </div>
        <label className="block space-y-1 text-sm font-semibold text-slate-700">
          Kode verifikasi
          <input
            type="text"
            value={token}
            onChange={(event) => {
              setToken(event.target.value.trim());
              setVerified(null);
              setMessage('');
              setActualHash('');
            }}
            maxLength={32}
            placeholder="32 karakter heksadesimal"
            autoComplete="off"
            className="block w-full rounded-lg border border-slate-300 p-3 font-mono text-sm"
          />
        </label>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setVerified(null);
            setMessage('');
            setActualHash('');
          }}
          className="block w-full rounded-lg border border-slate-300 p-3 text-sm"
        />
        <button
          type="button"
          disabled={!file || !/^[a-f0-9]{32}$/i.test(token) || loading}
          onClick={() => void handleVerify()}
          className="rounded-lg bg-blue-800 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Memeriksa SHA-256...' : 'Verifikasi PDF'}
        </button>
        {message && (
          <div className={`rounded-lg border p-4 text-sm font-semibold ${verified === true ? 'border-green-300 bg-green-50 text-green-800' : verified === false ? 'border-red-300 bg-red-50 text-red-800' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
            {message}
          </div>
        )}
        {actualHash && (
          <div className="space-y-1 break-all rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            <p className="font-bold">SHA-256 file yang diperiksa</p>
            <code>{actualHash}</code>
          </div>
        )}
      </section>
      <p className="text-xs leading-relaxed text-slate-500">Hasil terverifikasi berarti byte file identik dengan PDF resmi yang hash-nya disimpan di database. Perubahan sekecil apa pun pada file akan menghasilkan hash berbeda.</p>
    </main>
  );
}
