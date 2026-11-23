'use client';

import React, { useState } from 'react';
import { Participant, Question, Answer } from '@/types';
import { sounds } from '@/lib/audio';
import ParticipantTable from '@/components/admin/ParticipantTable';
import {
  RefreshCw,
  LogOut,
  Users,
  Database,
  AlertCircle,
  FileText,
  HardDrive,
} from 'lucide-react';

export default function AdminPortalPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'peserta' | 'bank_soal' | 'pdf_template'>('peserta');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);

  const [loadingParticipants, setLoadingParticipants] = useState<boolean>(false);
  const [syncingData, setSyncingData] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [htmlTemplate, setHtmlTemplate] = useState<string>('');
  const [cssTemplate, setCssTemplate] = useState<string>('');
  const [templateLoading, setTemplateLoading] = useState<boolean>(false);
  const [templateMessage, setTemplateMessage] = useState<string>('');

  const loadTemplate = async () => {
    setTemplateLoading(true);
    try {
      const response = await fetch('/api/pdf-template', { cache: 'no-store' });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error || 'Gagal memuat template PDF.');
      }
      setHtmlTemplate(json.data.html_template);
      setCssTemplate(json.data.css_template);
      setTemplateMessage('');
    } catch (error: unknown) {
      setTemplateMessage(error instanceof Error ? error.message : 'Gagal memuat template PDF.');
    } finally {
      setTemplateLoading(false);
    }
  };

  const loadDashboard = () => {
    setIsAuthenticated(true);
    void fetchParticipants();
    void handleSyncData();
    void loadTemplate();
  };

  // Verify admin credentials on the server and establish a secure session cookie.
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    try {
      const response = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error || 'Username atau password admin salah.');
      }
      sounds.playSuccess();
      loadDashboard();
    } catch (error: unknown) {
      sounds.playPop();
      setLoginError(error instanceof Error ? error.message : 'Login admin gagal.');
    }
  };

  const fetchParticipants = async () => {
    setLoadingParticipants(true);
    try {
      const res = await fetch('/api/participants', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal mengambil data peserta dari PostgreSQL.');
      }
      setParticipants(json.data);
    } catch (error: unknown) {
      setSyncMessage(error instanceof Error ? error.message : 'Gagal mengambil data peserta.');
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleSyncData = async () => {
    sounds.playPop();
    setSyncingData(true);
    setSyncMessage('');

    try {
      const res = await fetch('/api/questions', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal memuat soal dari PostgreSQL.');
      }
      setQuestions(json.data.questions);
      setAnswers(json.data.answers);
      setSyncMessage(`Database: ${json.data.questions.length} soal, ${json.data.answers.length} pilihan`);
      sounds.playSuccess();
      setTimeout(() => setSyncMessage(''), 5000);
    } catch (error: unknown) {
      setSyncMessage(error instanceof Error ? error.message : 'Gagal memuat bank soal.');
    } finally {
      setSyncingData(false);
    }
  };

  const handleSaveTemplate = async () => {
    setTemplateLoading(true);
    setTemplateMessage('');
    try {
      const response = await fetch('/api/pdf-template', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html_template: htmlTemplate, css_template: cssTemplate }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error || 'Gagal menyimpan template PDF.');
      }
      setTemplateMessage(json.message);
    } catch (error: unknown) {
      setTemplateMessage(error instanceof Error ? error.message : 'Gagal menyimpan template PDF.');
    } finally {
      setTemplateLoading(false);
    }
  };

  const handleLogout = () => {
    sounds.playPop();
    void fetch('/api/admin/session', { method: 'DELETE' });
    setIsAuthenticated(false);
    setUsername('');
    setPassword('');
  };

  // Tampilan Login Jika Belum Terautentikasi
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FFFDF0] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border-4 border-black p-6 shadow-[8px_8px_0px_#000]">
          <div className="inline-block bg-[#FF6B8B] text-black border-2 border-black px-3 py-1 font-black text-xs uppercase mb-3">
            Admin Access Only
          </div>
          <h1 className="text-2xl font-black uppercase mb-1">Login Admin</h1>
          <p className="text-xs font-bold text-neutral-600 mb-5">
            Masuk untuk mengelola data peserta dan sinkronisasi ujian.
          </p>

          {loginError && (
            <div className="mb-4 bg-[#FF6B8B] border-2 border-black p-2.5 font-bold text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block font-black text-xs uppercase mb-1">Username</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Username admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none focus:bg-yellow-50 focus:shadow-[2px_2px_0px_#000] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block font-black text-xs uppercase mb-1">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none focus:bg-yellow-50 focus:shadow-[2px_2px_0px_#000] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#FFE600] text-black border-3 border-black py-3.5 font-black uppercase text-sm tracking-wider shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              Masuk Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Tampilan Dashboard Admin (PC-First)
  return (
    <div className="min-h-screen bg-[#FFFDF0] text-black p-4 md:p-8 font-sans">
      {/* Top Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 bg-white border-4 border-black p-4 md:p-5 mb-6 shadow-[6px_6px_0px_#000]">
        <div className="flex items-center gap-3">
          <div className="bg-[#FFE600] border-2 border-black px-3 py-1.5 font-black text-sm uppercase">
            CBT Admin Portal
          </div>
          <span className="font-bold text-xs text-neutral-500 hidden md:inline">
            Data tersimpan di PostgreSQL
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/google-drive/connect"
            className="flex items-center gap-2 bg-[#52FFA8] text-black border-2 border-black px-3.5 py-1.5 font-black text-xs uppercase shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Hubungkan Google Drive</span>
          </a>

          {/* Reload published question data. */}
          <button
            type="button"
            onClick={handleSyncData}
            disabled={syncingData}
            className="flex items-center gap-2 bg-[#00F0FF] text-black border-2 border-black px-3.5 py-1.5 font-black text-xs uppercase shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingData ? 'animate-spin' : ''}`} />
            <span>{syncingData ? 'Memuat...' : 'Muat Ulang Soal'}</span>
          </button>

          {/* Notifikasi Sinkronisasi */}
          {syncMessage && (
            <span className="bg-[#52FFA8] border border-black px-2.5 py-1 text-xs font-black uppercase">
              {syncMessage}
            </span>
          )}

          {/* Tombol Logout */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-[#FF6B8B] text-black border-2 border-black px-3.5 py-1.5 font-black text-xs uppercase shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Konten Dashboard */}
      <main className="bg-white border-4 border-black p-5 md:p-6 shadow-[6px_6px_0px_#000]">
        {/* Navigasi Tab */}
        <div className="flex flex-wrap items-center gap-3 border-b-3 border-black pb-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('peserta')}
            className={`px-4 py-2 border-2 border-black font-black text-xs uppercase flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'peserta'
                ? 'bg-[#FFE600] shadow-[3px_3px_0px_#000]'
                : 'bg-neutral-100 hover:bg-neutral-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Peserta (db_participants)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank_soal')}
            className={`px-4 py-2 border-2 border-black font-black text-xs uppercase flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'bank_soal'
                ? 'bg-[#FFE600] shadow-[3px_3px_0px_#000]'
                : 'bg-neutral-100 hover:bg-neutral-200'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Bank Soal ({questions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pdf_template')}
            className={`px-4 py-2 border-2 border-black font-black text-xs uppercase flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'pdf_template'
                ? 'bg-[#FFE600] shadow-[3px_3px_0px_#000]'
                : 'bg-neutral-100 hover:bg-neutral-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Template PDF</span>
          </button>
        </div>

        {/* Tab 1: Tabel Peserta (db_peserta) */}
        {activeTab === 'peserta' && (
          <ParticipantTable
            participants={participants}
            loading={loadingParticipants}
            onRefresh={fetchParticipants}
          />
        )}

        {/* Tab 2: Published questions and answers from PostgreSQL */}
        {activeTab === 'bank_soal' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#FFFDF0] border-2 border-black p-3">
              <span className="font-bold text-xs">
                Soal dan pilihan yang tampil pada tes berasal dari tabel <b>db_question</b> dan <b>db_answer</b>.
              </span>
            </div>

            {questions.length === 0 ? (
              <div className="p-8 border-2 border-dashed border-black text-center font-bold text-neutral-500">
                Belum ada soal terbit pada PostgreSQL.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {questions.map((q, idx) => {
                  const qAnswers = answers.filter((a) => a.question_id === q.question_id);
                  return (
                    <div
                      key={q.question_id || idx}
                      className="border-3 border-black p-4 bg-neutral-50 shadow-[3px_3px_0px_#000]"
                    >
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-black">
                        <span className="font-black text-xs bg-black text-white px-2 py-0.5">
                          ID: {q.question_id}
                        </span>
                        <span className="font-bold text-[11px] bg-yellow-200 border border-black px-2 py-0.5">
                          {q.question_type}
                        </span>
                      </div>

                      {q.question_image_url && (
                        <div className="mb-2 border border-black bg-white p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={q.question_image_url}
                            alt="Media Soal"
                            className="w-full h-32 object-contain"
                          />
                        </div>
                      )}

                      <p className="font-bold text-xs mb-3">{q.question_text}</p>

                      <div className="space-y-1.5 border-t border-black pt-2">
                        {qAnswers.map((ans) => (
                          <div
                            key={ans.answer_id}
                            className={`p-1.5 border border-black text-xs font-semibold flex items-center justify-between ${
                              ans.is_true === 'TRUE' ? 'bg-[#52FFA8]' : 'bg-white'
                            }`}
                          >
                            <span>{ans.answer_text}</span>
                            {ans.is_true === 'TRUE' && (
                              <span className="font-black text-[10px] uppercase bg-black text-white px-1">
                                Benar
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pdf_template' && (
          <div className="space-y-4">
            <p className="border-2 border-black bg-[#FFFDF0] p-3 text-sm font-bold">
              Template laporan A4 disimpan di PostgreSQL, tabel <b>db_pdf_template</b>.
              Placeholder utama: {' {{nama_lengkap}}'}, {' {{nik_ktp}}'}, {' {{participant_id}}'},
              {' {{completed_at}}'}, {' {{final_score}}'}, {' {{status_result}}'},
              {' {{SUBCATEGORY_CHART_ROWS}}'}, {' {{CATEGORY_CHART_COLUMNS}}'},
              {' {{dominance}}'}, {' {{influence}}'}, {' {{steadiness}}'},
              {' {{conscientiousness}}'}, {' {{verification_url}}'}, {' {{verification_code}}'}, serta field analisis AI {' {{ai_strength_text}}'},
              {' {{ai_weakness_text}}'}, dan {' {{ai_development_text}}'}.
            </p>
            {templateMessage && (
              <p role="status" className="border-2 border-black bg-[#FFE600] p-3 text-sm font-bold">
                {templateMessage}
              </p>
            )}
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="space-y-2 text-xs font-black uppercase">
                HTML Template
                <textarea
                  value={htmlTemplate}
                  onChange={(event) => setHtmlTemplate(event.target.value)}
                  disabled={templateLoading}
                  rows={18}
                  maxLength={50_000}
                  className="w-full border-2 border-black p-3 font-mono text-xs font-normal normal-case"
                  spellCheck={false}
                />
              </label>
              <label className="space-y-2 text-xs font-black uppercase">
                CSS Template
                <textarea
                  value={cssTemplate}
                  onChange={(event) => setCssTemplate(event.target.value)}
                  disabled={templateLoading}
                  rows={18}
                  maxLength={50_000}
                  className="w-full border-2 border-black p-3 font-mono text-xs font-normal normal-case"
                  spellCheck={false}
                />
              </label>
            </div>
            <div className="space-y-2">
              <h2 className="font-black uppercase">Pratinjau HTML</h2>
              <iframe
                title="Pratinjau template PDF"
                sandbox=""
                srcDoc={`<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:"><style>${cssTemplate.replace(/<\/style/gi, '<\\/style')}</style></head><body>${htmlTemplate}</body></html>`}
                className="h-[480px] w-full border-2 border-black bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveTemplate}
              disabled={templateLoading || htmlTemplate.trim() === ''}
              className="border-3 border-black bg-[#52FFA8] px-5 py-3 font-black uppercase shadow-[4px_4px_0px_#000] disabled:opacity-50"
            >
              {templateLoading ? 'Menyimpan...' : 'Simpan Template PDF'}
            </button>
          </div>
        )}

      </main>
    </div>
  );
}