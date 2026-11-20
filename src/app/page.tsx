'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Question, Answer } from '@/types';
import { sounds } from '@/lib/audio';
import { DEFAULT_PDF_CSS_TEMPLATE } from '@/lib/pdf-template';
import Timer from '@/components/test/Timer';
import QuestionCard from '@/components/test/QuestionCard';
import {
  Clock,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  User,
  MapPin,
  Calendar,
  CreditCard,
  Phone,
  Mail,
  Home,
} from 'lucide-react';

const TEST_DURATION_SECONDS = 3600;
const LEAVE_PENALTY_SECONDS = 600;
const QUESTION_DURATION_SECONDS = 60;
const QUESTION_COUNTDOWN_SECONDS = 10;
const PROGRESS_STORAGE_KEY = 'cbt-participant-progress';

interface ParticipantForm {
  user_id: string;
  nama_lengkap: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  nik_ktp: string;
  alamat_lengkap: string;
  no_telp: string;
  email: string;
}

interface StoredProgress {
  version: 1;
  step: 'register' | 'description' | 'test';
  form: ParticipantForm;
  questions: Question[];
  answers: Answer[];
  currentIndex: number;
  selectedAnswers: Record<string, string>;
  deadline: number | null;
  questionDeadline: number | null;
  violationNoticeOpen: boolean;
  hiddenDuringTest: boolean;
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

function getPdfImageUrl(value: string): string {
  const imageUrl = value.trim();
  if (!imageUrl) return '';
  if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(imageUrl)) return imageUrl;

  try {
    const url = new URL(imageUrl, window.location.origin);
    return url.protocol === 'https:' || url.origin === window.location.origin ? url.href : '';
  } catch {
    return '';
  }
}

function createParticipantHeader(participant: ParticipantForm): string {
  const fields: Array<[string, string]> = [
    ['Nama lengkap', participant.nama_lengkap],
    ['ID peserta', participant.user_id],
    ['NIK', participant.nik_ktp],
    ['Tempat / tanggal lahir', `${participant.tempat_lahir}, ${participant.tanggal_lahir}`],
    ['Alamat', participant.alamat_lengkap],
    ['No. telepon', participant.no_telp],
    ['Email', participant.email],
  ];

  return `<section class="pdf-participant">${fields.map(([label, value]) => `
    <div class="pdf-participant__item">
      <span class="pdf-participant__label">${escapeHtml(label)}</span>
      <span>:</span>
      <span class="pdf-participant__value">${escapeHtml(value)}</span>
    </div>
  `).join('')}</section>`;
}

function createQuestionnaireHtml(
  questions: Question[],
  answers: Answer[],
  selectedAnswers: Record<string, string>,
  answerKey: Record<string, string[]>
): string {
  const sections: Array<{ type: string; personalityType: boolean; questions: string[] }> = [];

  questions.forEach((question, index) => {
    const questionType = question.question_type || 'Pertanyaan';
    let section = sections[sections.length - 1];
    if (!section || section.type !== questionType) {
      section = {
        type: questionType,
        personalityType: /likert|disc|yes\/no/i.test(questionType),
        questions: [],
      };
      sections.push(section);
    }

    const questionAnswers = answers.filter((answer) => answer.question_id === question.question_id);
    const selectedAnswerId = selectedAnswers[question.question_id];
    const isScored = question.is_scored !== false;
    const compactOptions = !isScored && questionAnswers.length >= 4 ? ' pdf-options--compact' : '';
    const answerOptions = questionAnswers.map((answer) => {
      const isSelected = selectedAnswerId === answer.answer_id;
      const isCorrect = isScored && (answerKey[question.question_id] ?? []).includes(answer.answer_id);
      const optionClass = isCorrect
        ? ' pdf-option--correct'
        : isSelected && !isScored
          ? ' pdf-option--selected-unscored'
          : isSelected
            ? ' pdf-option--selected-wrong'
            : '';
      const imageUrl = getPdfImageUrl(answer.answer_image_url);
      const image = imageUrl
        ? `<img class="pdf-option__image" src="${escapeHtml(imageUrl)}" alt="" crossorigin="anonymous">`
        : '';

      return `<div class="pdf-option${optionClass}">
        <span class="pdf-option__checkbox">${isSelected ? '&#10003;' : ''}</span>
        <span class="pdf-option__label">${escapeHtml(answer.answer_text)}${image}</span>
      </div>`;
    }).join('');

    const questionImageUrl = getPdfImageUrl(question.question_image_url);
    const questionImage = questionImageUrl
      ? `<img class="pdf-question__image" src="${escapeHtml(questionImageUrl)}" alt="" crossorigin="anonymous">`
      : '';

    const questionHtml = `<article class="pdf-question">
      <div class="pdf-question__prompt">
        <span class="pdf-question__number">${index + 1}.</span>
        <span class="pdf-question__text">${escapeHtml(question.question_text)}</span>
      </div>
      ${questionImage}
      <div class="pdf-options${compactOptions}">${answerOptions}</div>
    </article>`;
    section.questions.push(questionHtml);
  });

  if (!questions.length) {
    return '<div class="pdf-questionnaire"><p>Tidak ada pertanyaan yang tersedia.</p></div>';
  }

  const sectionHtml = sections.map((section) => `
    <section class="pdf-type-section">
      <h2 class="pdf-type-heading${section.personalityType ? ' pdf-type-heading--personality' : ''}">&gt;&gt; ${escapeHtml(section.type)}</h2>
      ${section.questions.join('')}
    </section>
  `).join('');
  return `<section class="pdf-questionnaire"><div class="pdf-question-columns">${sectionHtml}</div></section>`;
}

function createPdfDocument(
  htmlTemplate: string,
  cssTemplate: string,
  participant: ParticipantForm,
  score: string,
  questions: Question[],
  answers: Answer[],
  selectedAnswers: Record<string, string>,
  answerKey: Record<string, string[]>
): string {
  const questionnaire = createQuestionnaireHtml(questions, answers, selectedAnswers, answerKey);
  const participantHeader = createParticipantHeader(participant);
  const statusResult = Number(score) >= 75 ? 'LULUS' : 'GAGAL';
  const values: Record<string, string> = {
    nama_lengkap: participant.nama_lengkap,
    participant_id: participant.user_id,
    tanggal_lahir: participant.tanggal_lahir,
    tanggal_hasil: new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date()),
    final_score: score,
    status_result: statusResult,
  };
  const resolvedTemplate = htmlTemplate.replace(/\{\{([a-z_]+)\}\}/gi, (placeholder, key: string) => {
    if (key.toLowerCase() === 'participant_header') return participantHeader;
    return Object.hasOwn(values, key) ? escapeHtml(values[key]) : placeholder;
  });
  const html = /\{\{questionnaire\}\}/i.test(resolvedTemplate)
    ? resolvedTemplate.replace(/\{\{questionnaire\}\}/gi, questionnaire)
    : `${resolvedTemplate}${questionnaire}`;
  const css = `${DEFAULT_PDF_CSS_TEMPLATE}\n${cssTemplate}`.replace(/<\/style/gi, '<\\/style');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; font-src data:"><style>${css}</style><style>body{box-sizing:border-box;width:794px;min-height:1123px;margin:0;padding:0;background:#fff}#pdf-root{width:794px;min-height:1123px}</style></head><body><div id="pdf-root">${html}</div></body></html>`;
}

export default function ParticipantPage() {
  const [step, setStep] = useState<'register' | 'description' | 'test' | 'finished'>('register');
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [duplicateWarningOpen, setDuplicateWarningOpen] = useState<boolean>(false);
  const [duplicateWarningMessage, setDuplicateWarningMessage] = useState<string>('');
  const [finalScore, setFinalScore] = useState<string | null>(null);
  const [scorePending, setScorePending] = useState<boolean>(false);
  const [pdfLink, setPdfLink] = useState<string | null>(null);
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'pending' | 'loading' | 'ready' | 'error'>('idle');
  const [pdfDocument, setPdfDocument] = useState<string>('');
  const [pdfError, setPdfError] = useState<string>('');
  const pdfFrameRef = useRef<HTMLIFrameElement | null>(null);
  const pdfGenerationStartedRef = useRef(false);
  const [rulesAccepted, setRulesAccepted] = useState<boolean>(false);

  // Published question and answer data from PostgreSQL.
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  const [timeLeft, setTimeLeft] = useState<number>(TEST_DURATION_SECONDS);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [questionDeadline, setQuestionDeadline] = useState<number | null>(null);
  const [questionCountdown, setQuestionCountdown] = useState<number | null>(null);
  const [violationNoticeOpen, setViolationNoticeOpen] = useState<boolean>(false);
  const [hiddenDuringTest, setHiddenDuringTest] = useState<boolean>(false);
  const [restoreReady, setRestoreReady] = useState<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const questionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const questionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadlineRef = useRef<number | null>(null);
  const questionDeadlineRef = useRef<number | null>(null);
  const stepRef = useRef(step);
  const currentIndexRef = useRef(currentIndex);
  const questionsRef = useRef(questions);
  const hiddenDuringTestRef = useRef(false);
  const submittingRef = useRef(false);
  const alarmPlayedRef = useRef(false);
  const formRef = useRef<ParticipantForm | null>(null);
  const selectedAnswersRef = useRef(selectedAnswers);
  const progressRef = useRef<StoredProgress | null>(null);
  const autoSubmitRef = useRef<() => void>(() => {});
  const questionTimeoutHandlerRef = useRef<() => void>(() => {});

  // Form Data Diri Peserta
  const [form, setForm] = useState({
    user_id: '',
    nama_lengkap: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    nik_ktp: '',
    alamat_lengkap: '',
    no_telp: '+62',
    email: '',
  });

  stepRef.current = step;
  deadlineRef.current = deadline;
  questionDeadlineRef.current = questionDeadline;
  currentIndexRef.current = currentIndex;
  questionsRef.current = questions;
  hiddenDuringTestRef.current = hiddenDuringTest;
  formRef.current = form;
  selectedAnswersRef.current = selectedAnswers;
  progressRef.current = step === 'finished' ? null : {
    version: 1,
    step,
    form,
    questions,
    answers,
    currentIndex,
    selectedAnswers,
    deadline,
    questionDeadline,
    violationNoticeOpen,
    hiddenDuringTest,
  };

  // Restore an unfinished registration or test after a reload in the same tab.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PROGRESS_STORAGE_KEY);
      if (saved) {
        const progress = JSON.parse(saved) as StoredProgress;
        const validForm =
          progress.form &&
          ['user_id', 'nama_lengkap', 'tempat_lahir', 'tanggal_lahir', 'nik_ktp', 'alamat_lengkap', 'no_telp', 'email']
            .every((key) => typeof progress.form[key as keyof ParticipantForm] === 'string');
        const validStep = ['register', 'description', 'test'].includes(progress.step);
        const validTestState = progress.step === 'register' || (
          Array.isArray(progress.questions) &&
          progress.questions.length > 0 &&
          Array.isArray(progress.answers)
        );

        if (progress.version === 1 && validForm && validStep && validTestState) {
          setForm(progress.form);
          setQuestions(progress.questions || []);
          setAnswers(progress.answers || []);
          setCurrentIndex(progress.currentIndex || 0);
          setSelectedAnswers(progress.selectedAnswers || {});
          setViolationNoticeOpen(Boolean(progress.violationNoticeOpen));
          setHiddenDuringTest(Boolean(progress.hiddenDuringTest));
          if (progress.step === 'test' && Number.isFinite(progress.deadline)) {
            setDeadline(progress.deadline);
            setTimeLeft(Math.max(0, Math.ceil((progress.deadline - Date.now()) / 1000)));
            setQuestionDeadline(
              Number.isFinite(progress.questionDeadline)
                ? progress.questionDeadline
                : Date.now() + QUESTION_DURATION_SECONDS * 1000
            );
          }
          setStep(progress.step);
        } else {
          sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
        }
      }
    } catch (error) {
      console.error('Gagal memulihkan progres peserta:', error);
      setErrorMessage('Progres sebelumnya tidak dapat dipulihkan. Silakan lanjutkan atau isi ulang data.');
    } finally {
      setRestoreReady(true);
    }
  }, []);

  useEffect(() => {
    if (!restoreReady) return;
    if (step === 'finished') {
      try {
        sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
      } catch (error) {
        console.error('Gagal menghapus progres peserta:', error);
      }
      return;
    }

    const hasFormData = Object.entries(form).some(([key, value]) => key !== 'no_telp' || value !== '+62');
    if (!hasFormData && step === 'register') {
      try {
        sessionStorage.removeItem(PROGRESS_STORAGE_KEY);
      } catch (error) {
        console.error('Gagal menghapus progres peserta:', error);
      }
      return;
    }

    try {
      sessionStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressRef.current));
    } catch (error) {
      console.error('Gagal menyimpan progres peserta:', error);
      setErrorMessage('Progres tidak dapat disimpan di browser ini. Jangan muat ulang halaman.');
    }
  }, [
    restoreReady,
    step,
    form,
    questions,
    answers,
    currentIndex,
    selectedAnswers,
    deadline,
    questionDeadline,
    violationNoticeOpen,
    hiddenDuringTest,
  ]);

  useEffect(() => {
    const hasFormData = Object.entries(form).some(([key, value]) => key !== 'no_telp' || value !== '+62');
    if (!hasFormData && step === 'register') return;

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
      try {
        if (progressRef.current) {
          sessionStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressRef.current));
        }
      } catch (error) {
        console.error('Gagal menyimpan progres sebelum halaman ditinggalkan:', error);
      }
    };

    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [form, step]);

  const applyLeavePenalty = () => {
    hiddenDuringTestRef.current = false;
    setHiddenDuringTest(false);
    setViolationNoticeOpen(true);

    const currentDeadline = deadlineRef.current;
    if (currentDeadline === null) return;

    const nextDeadline = currentDeadline - LEAVE_PENALTY_SECONDS * 1000;
    deadlineRef.current = nextDeadline;
    setDeadline(nextDeadline);
    const remaining = Math.max(0, Math.ceil((nextDeadline - Date.now()) / 1000));
    setTimeLeft(remaining);
    if (remaining === 0) autoSubmitRef.current();
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (stepRef.current !== 'test') return;

      if (document.visibilityState === 'hidden') {
        hiddenDuringTestRef.current = true;
        setHiddenDuringTest(true);
      } else if (hiddenDuringTestRef.current) {
        applyLeavePenalty();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (
      restoreReady &&
      stepRef.current === 'test' &&
      hiddenDuringTestRef.current &&
      document.visibilityState === 'visible'
    ) {
      applyLeavePenalty();
    }
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [restoreReady]);

  useEffect(() => {
    if (!violationNoticeOpen) return;
    const timeout = setTimeout(() => setViolationNoticeOpen(false), 3000);
    return () => clearTimeout(timeout);
  }, [violationNoticeOpen]);

  // Load the published question bank from PostgreSQL.
  const fetchQuestionsFromDatabase = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/questions', { cache: 'no-store' });
      const json = await res.json();
      if (json.success && Array.isArray(json.data.questions) && json.data.questions.length > 0) {
        setQuestions(json.data.questions);
        setAnswers(json.data.answers);
        return true;
      } else {
        setErrorMessage('Daftar pertanyaan belum tersedia di PostgreSQL.');
        return false;
      }
    } catch {
      setErrorMessage('Gagal menghubungkan ke database soal PostgreSQL.');
      return false;
    }
  };

  // Use an absolute deadline so background-tab timer throttling does not pause the exam.
  useEffect(() => {
    if (step !== 'test' || deadline === null) return;

    const updateTimeLeft = () => {
      const remaining = Math.max(0, Math.ceil((deadlineRef.current! - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        autoSubmitRef.current();
        return false;
      }
      return true;
    };

    if (updateTimeLeft()) {
      timerRef.current = setInterval(updateTimeLeft, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step, deadline]);

  useEffect(() => {
    if (step !== 'test' || questionDeadline === null) return;

    let timeoutScheduled = false;
    const updateQuestionCountdown = () => {
      const currentDeadline = questionDeadlineRef.current;
      if (currentDeadline === null) return;

      const secondsRemaining = Math.max(
        0,
        Math.ceil((currentDeadline - Date.now()) / 1000)
      );
      setQuestionCountdown(
        secondsRemaining <= QUESTION_COUNTDOWN_SECONDS ? secondsRemaining : null
      );

      if (secondsRemaining === 0 && !timeoutScheduled) {
        timeoutScheduled = true;
        questionTimeoutRef.current = setTimeout(
          () => questionTimeoutHandlerRef.current(),
          500
        );
      }
    };

    updateQuestionCountdown();
    questionTimerRef.current = setInterval(updateQuestionCountdown, 250);

    return () => {
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
      if (questionTimeoutRef.current) clearTimeout(questionTimeoutRef.current);
      questionTimerRef.current = null;
      questionTimeoutRef.current = null;
    };
  }, [step, questionDeadline]);

  // Format otomatis tanggal lahir dd/mm/yyyy
  const handleDateChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '');
    let formatted = cleaned;
    if (cleaned.length > 2 && cleaned.length <= 4) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
    } else if (cleaned.length > 4) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}/${cleaned.slice(4, 8)}`;
    }
    setForm((prev) => ({ ...prev, tanggal_lahir: formatted }));
  };

  // Format otomatis nomor telepon diawali +62
  const handlePhoneChange = (val: string) => {
    if (!val.startsWith('+62')) {
      setForm((prev) => ({ ...prev, no_telp: '+62' }));
      return;
    }
    const cleanNumbers = '+62' + val.slice(3).replace(/\D/g, '');
    setForm((prev) => ({ ...prev, no_telp: cleanNumbers }));
  };

  // Submit Registrasi Peserta
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!/^\d{16}$/.test(form.nik_ktp.trim())) {
      setErrorMessage('NIK KTP harus terdiri tepat dari 16 digit angka.');
      return;
    }

    const dateRegex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
    const [day, month, year] = form.tanggal_lahir.split('/').map(Number);
    const birthDate = new Date(Date.UTC(year, month - 1, day));
    if (
      !dateRegex.test(form.tanggal_lahir) ||
      birthDate.getUTCFullYear() !== year ||
      birthDate.getUTCMonth() + 1 !== month ||
      birthDate.getUTCDate() !== day
    ) {
      setErrorMessage('Format tanggal lahir harus dd/mm/yyyy (contoh: 17/08/1995)');
      return;
    }

    const phoneDigits = form.no_telp.replace(/\D/g, '');
    if (!/^62\d{10,12}$/.test(phoneDigits)) {
      setErrorMessage('Nomor telepon harus terdiri dari 12–14 digit angka dan diawali 62.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMessage('Format email tidak valid.');
      return;
    }

    sounds.playPop();
    setLoading(true);

    try {
      const fetchSuccess = await fetchQuestionsFromDatabase();
      if (!fetchSuccess) return;

      const saveRes = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: form.nama_lengkap,
          tempat_lahir: form.tempat_lahir,
          tanggal_lahir: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
          nik_ktp: form.nik_ktp,
          alamat_lengkap: form.alamat_lengkap,
          no_telp: phoneDigits,
          email: form.email,
        }),
      });
      const saveJson = await saveRes.json();

      if (saveRes.status === 409) {
        setDuplicateWarningMessage(saveJson.error || 'Identitas peserta sudah terdaftar.');
        setDuplicateWarningOpen(true);
        return;
      }

      if (!saveRes.ok || !saveJson.success) {
        throw new Error(saveJson.error || 'Gagal menyimpan data peserta.');
      }

      const participantId = saveJson.data?.participant_id;
      if (typeof participantId !== 'string' || !/^USR-\d{6}$/.test(participantId)) {
        throw new Error('Database tidak mengembalikan ID peserta yang valid.');
      }
      setForm({ ...form, user_id: participantId });

      setStep('description');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kendala saat mengirim data.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Masuk ke Halaman Tes
  const handleStartTest = () => {
    if (!rulesAccepted) return;
    sounds.playSuccess();
    alarmPlayedRef.current = false;
    currentIndexRef.current = 0;
    setCurrentIndex(0);
    const newDeadline = Date.now() + TEST_DURATION_SECONDS * 1000;
    deadlineRef.current = newDeadline;
    setDeadline(newDeadline);
    setTimeLeft(TEST_DURATION_SECONDS);
    const newQuestionDeadline = Date.now() + QUESTION_DURATION_SECONDS * 1000;
    questionDeadlineRef.current = newQuestionDeadline;
    setQuestionDeadline(newQuestionDeadline);
    setQuestionCountdown(null);
    hiddenDuringTestRef.current = false;
    setHiddenDuringTest(false);
    setStep('test');
  };

  // Pilih Jawaban
  const handleSelectAnswer = (answerId: string) => {
    const currentQ = questionsRef.current[currentIndexRef.current];
    if (!currentQ) return;

    const updatedAnswers = {
      ...selectedAnswersRef.current,
      [currentQ.question_id]: answerId,
    };
    selectedAnswersRef.current = updatedAnswers;
    setSelectedAnswers(updatedAnswers);
  };

  const advanceToNextQuestion = () => {
    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex >= questionsRef.current.length) {
      questionDeadlineRef.current = null;
      setQuestionDeadline(null);
      setQuestionCountdown(null);
      handleFinalSubmit();
      return;
    }

    currentIndexRef.current = nextIndex;
    setCurrentIndex(nextIndex);
    const nextDeadline = Date.now() + QUESTION_DURATION_SECONDS * 1000;
    questionDeadlineRef.current = nextDeadline;
    setQuestionDeadline(nextDeadline);
    setQuestionCountdown(null);
  };

  // Pindah ke Soal Berikutnya atau Selesai
  const handleNextQuestion = () => {
    const currentQ = questionsRef.current[currentIndexRef.current];
    if (!currentQ || !selectedAnswersRef.current[currentQ.question_id]) {
      alert('Pertanyaan wajib dijawab sebelum melanjutkan!');
      return;
    }

    advanceToNextQuestion();
  };

  // Save answered questions and calculate the final score in PostgreSQL.
  const handleFinalSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    const answersArray = Object.entries(selectedAnswersRef.current).map(([qid, aid]) => ({
      question_id: qid,
      answer_id: aid,
    }));

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: formRef.current?.user_id,
          answers: answersArray,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setFinalScore(json.data?.final_score ?? null);
        setScorePending(false);
        sounds.playSuccess();
        setStep('finished');
      } else {
        alert('Gagal mengirim lembar jawaban: ' + (json.error || 'Kesalahan sistem'));
      }
    } catch {
      alert('Koneksi terputus saat menyimpan lembar jawaban.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // Auto-submit bila waktu habis (3600 detik)
  const handleAutoSubmit = async () => {
    if (submittingRef.current) return;
    if (!alarmPlayedRef.current) {
      sounds.playAlarm();
      alarmPlayedRef.current = true;
    }
    submittingRef.current = true;
    setSubmitting(true);
    const answersArray = Object.entries(selectedAnswersRef.current).map(([qid, aid]) => ({
      question_id: qid,
      answer_id: aid,
    }));

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: formRef.current?.user_id,
          answers: answersArray,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal menyimpan jawaban otomatis.');
      }
      setFinalScore(json.data?.final_score ?? null);
      setScorePending(false);
      sounds.playSuccess();
      setStep('finished');
    } catch (error) {
      console.error('Gagal mengirim jawaban otomatis:', error);
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menyimpan jawaban otomatis.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleQuestionTimeout = () => {
    if (stepRef.current !== 'test' || submittingRef.current) return;
    if (
      questionDeadlineRef.current === null ||
      Date.now() < questionDeadlineRef.current
    ) {
      return;
    }

    if (deadlineRef.current !== null && Date.now() >= deadlineRef.current) {
      autoSubmitRef.current();
      return;
    }

    const currentQ = questionsRef.current[currentIndexRef.current];
    if (!currentQ) return;

    advanceToNextQuestion();
  };

  autoSubmitRef.current = handleAutoSubmit;
  questionTimeoutHandlerRef.current = handleQuestionTimeout;

  const handleCreatePdf = async () => {
    if (pdfGenerationStartedRef.current || !form.user_id || !finalScore) return;
    const documentBody = pdfFrameRef.current?.contentDocument?.getElementById('pdf-root');
    if (!documentBody) return;

    pdfGenerationStartedRef.current = true;
    setPdfStatus('loading');
    setPdfError('');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const canvas = await html2canvas(documentBody, {
        scale: 2,
        backgroundColor: '#ffffff',
        width: 794,
        windowWidth: 794,
        useCORS: true,
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageHeight = canvas.width * 297 / 210;
      const reportRect = documentBody.getBoundingClientRect();
      const scale = canvas.width / reportRect.width;
      const splitRegions = Array.from(
        documentBody.querySelectorAll<HTMLElement>('.pdf-question, .pdf-type-heading')
      ).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          top: (rect.top - reportRect.top) * scale,
          bottom: (rect.bottom - reportRect.top) * scale,
        };
      });
      const slices: Array<{ sourceY: number; height: number }> = [];
      let sourceY = 0;

      while (sourceY < canvas.height) {
        const targetY = Math.min(sourceY + pageHeight, canvas.height);
        let sliceEnd = targetY;
        if (targetY < canvas.height) {
          const minimumY = sourceY + pageHeight * 0.72;
          const candidates = splitRegions
            .map((region) => region.bottom)
            .filter((boundary) =>
              boundary >= minimumY &&
              boundary <= targetY &&
              !splitRegions.some((region) => region.top < boundary - 1 && region.bottom > boundary + 1)
            );
          if (candidates.length > 0) sliceEnd = Math.max(...candidates);
        }

        slices.push({ sourceY, height: sliceEnd - sourceY });
        sourceY = sliceEnd;
      }

      for (let page = 0; page < slices.length; page += 1) {
        const { sourceY: sliceY, height: sliceHeight } = slices[page];
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;
        const context = pageCanvas.getContext('2d');
        if (!context) throw new Error('Tidak dapat menyiapkan halaman PDF.');
        context.drawImage(canvas, 0, sliceY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

        if (page > 0) pdf.addPage();
        pdf.addImage(
          pageCanvas.toDataURL('image/jpeg', 0.92),
          'JPEG',
          0,
          0,
          210,
          sliceHeight * 210 / canvas.width
        );
      }

      const formData = new FormData();
      formData.append('participant_id', form.user_id);
      formData.append('file', pdf.output('blob'), 'hasil-tes.pdf');
      const response = await fetch('/api/results/pdf', { method: 'POST', body: formData });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data?.pdf_link) {
        throw new Error(result.error || 'PDF hasil tes gagal diunggah.');
      }
      setPdfLink(result.data.pdf_link);
      setFinalScore(String(result.data.final_score));
      setPdfStatus('ready');
    } catch (error: unknown) {
      setPdfError(error instanceof Error ? error.message : 'PDF hasil tes gagal dibuat.');
      setPdfStatus('error');
    } finally {
      pdfGenerationStartedRef.current = false;
    }
  };

  useEffect(() => {
    if (step !== 'finished' || !form.user_id) return;
    let active = true;

    const loadResultTemplate = async () => {
      try {
        const [scoreResponse, templateResponse] = await Promise.all([
          fetch(`/api/participants/${encodeURIComponent(form.user_id)}/score`, { cache: 'no-store' }),
          fetch('/api/pdf-template', { cache: 'no-store' }),
        ]);
        const [scoreResult, templateResult] = await Promise.all([
          scoreResponse.json(),
          templateResponse.json(),
        ]);
        if (!scoreResponse.ok || !scoreResult.success) {
          throw new Error(scoreResult.error || 'Gagal memuat nilai peserta.');
        }
        if (scoreResult.data?.pdf_link) {
          if (active) {
            setPdfLink(scoreResult.data.pdf_link);
            setFinalScore(String(scoreResult.data.final_score));
            setPdfStatus('ready');
          }
          return;
        }
        if (!templateResponse.ok || !templateResult.success) {
          throw new Error(templateResult.error || 'Gagal memuat template PDF.');
        }
        if (active) {
          const score = String(scoreResult.data.final_score ?? finalScore ?? '');
          setFinalScore(score);
          setPdfDocument(createPdfDocument(
            templateResult.data.html_template,
            templateResult.data.css_template,
            form,
            score,
            questions,
            answers,
            selectedAnswers,
            scoreResult.data.answer_key ?? {}
          ));
          setPdfStatus('pending');
        }
      } catch (error: unknown) {
        if (active) {
          setPdfError(error instanceof Error ? error.message : 'Gagal menyiapkan hasil PDF.');
          setPdfStatus('error');
        }
      }
    };

    void loadResultTemplate();
    return () => {
      active = false;
    };
  }, [step, form, finalScore, questions, answers, selectedAnswers]);

  return (
    <div className="min-h-screen bg-[#FFFDF0] text-black font-sans py-6 px-4 flex flex-col justify-center items-center">
      {/* ============================================================ */}
      {/* 1. REGISTER PAGE (MOBILE-FIRST)                             */}
      {/* ============================================================ */}
      {step === 'register' && (
        <div className="w-full max-w-md bg-white border-4 border-black p-5 md:p-6 shadow-[6px_6px_0px_#000]">
          <div className="inline-block bg-[#FFE600] border-2 border-black px-3 py-1 font-black text-xs uppercase tracking-wider mb-2">
            Online Examination
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight mb-1">Pendaftaran Peserta</h1>
          <p className="text-xs font-bold text-neutral-600 mb-5">
            Lengkapi identitas diri Anda dengan valid untuk memulai tes.
          </p>

          {errorMessage && (
            <div className="mb-4 bg-[#FF6B8B] border-2 border-black p-3 font-bold text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            {/* Nama Lengkap */}
            <div>
              <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                <User className="w-3.5 h-3.5" /> Nama Lengkap *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Budi Pratama"
                value={form.nama_lengkap}
                onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none focus:bg-yellow-50 focus:shadow-[2px_2px_0px_#000] transition-all"
              />
            </div>

            {/* Tempat & Tanggal Lahir */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                  <MapPin className="w-3.5 h-3.5" /> Tempat Lahir *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Jakarta"
                  value={form.tempat_lahir}
                  onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })}
                  className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none focus:bg-yellow-50 transition-all"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                  <Calendar className="w-3.5 h-3.5" /> Tgl Lahir *
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="dd/mm/yyyy"
                  value={form.tanggal_lahir}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full border-2 border-black p-2.5 font-mono font-bold text-sm outline-none focus:bg-yellow-50 transition-all"
                />
              </div>
            </div>

            {/* NIK KTP */}
            <div>
              <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                <CreditCard className="w-3.5 h-3.5" /> NIK KTP (16 Digit) *
              </label>
              <input
                type="text"
                required
                maxLength={16}
                inputMode="numeric"
                placeholder="3201012345678901"
                value={form.nik_ktp}
                onChange={(e) => setForm({ ...form, nik_ktp: e.target.value.replace(/\D/g, '') })}
                className="w-full border-2 border-black p-2.5 font-mono font-bold text-sm outline-none focus:bg-yellow-50 transition-all"
              />
            </div>

            {/* Alamat Lengkap */}
            <div>
              <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                <Home className="w-3.5 h-3.5" /> Alamat Lengkap *
              </label>
              <textarea
                required
                rows={2}
                placeholder="Jl. Merdeka No. 45, RT 01 / RW 02"
                value={form.alamat_lengkap}
                onChange={(e) => setForm({ ...form, alamat_lengkap: e.target.value })}
                className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none resize-none focus:bg-yellow-50 transition-all"
              />
            </div>

            {/* No Telp (+62) */}
            <div>
              <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                <Phone className="w-3.5 h-3.5" /> No. Telp (Kode Negara +62) *
              </label>
              <input
                type="text"
                required
                maxLength={16}
                inputMode="tel"
                value={form.no_telp}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className="w-full border-2 border-black p-2.5 font-mono font-bold text-sm outline-none focus:bg-yellow-50 transition-all"
              />
            </div>

            {/* Email */}
            <div>
              <label className="flex items-center gap-1.5 font-black text-xs uppercase mb-1">
                <Mail className="w-3.5 h-3.5" /> Email *
              </label>
              <input
                type="email"
                required
                placeholder="peserta@email.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border-2 border-black p-2.5 font-bold text-sm outline-none focus:bg-yellow-50 transition-all"
              />
            </div>

            {/* Tombol Ajukan Test */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-4 bg-[#52FFA8] text-black border-3 border-black py-3.5 font-black uppercase text-sm tracking-wider shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Menyimpan & Memuat Soal...' : 'Ajukan Test'}
            </button>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. DESCRIPTION PAGE                                          */}
      {/* ============================================================ */}
      {step === 'description' && (
        <div className="w-full max-w-md bg-white border-4 border-black p-6 shadow-[6px_6px_0px_#000]">
          <div className="inline-block bg-[#00F0FF] border-2 border-black px-3 py-1 font-black text-xs uppercase mb-3">
            Aturan & Prosedur Test
          </div>

          <h2 className="text-base font-black text-neutral-600 uppercase">Selamat Datang,</h2>
          <h1 className="text-2xl font-black text-black uppercase mb-5 leading-tight">
            {form.nama_lengkap}
          </h1>

          <div className="space-y-3 bg-[#FFFDF0] border-3 border-black p-4 mb-6 text-sm font-bold">
            <div className="flex items-start gap-2.5">
              <Clock className="w-5 h-5 flex-shrink-0 text-black mt-0.5" />
              <span>Test akan berlangsung selama 60 menit.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 text-[#FF6B8B] mt-0.5" />
              <span>
                Pertanyaan yang sudah dijawab tidak bisa direvisi (Tidak ada tombol back/previous).
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 flex-shrink-0 text-black mt-0.5" />
              <span>
                Setiap soal memiliki waktu 1 menit. Jika waktu habis, soal otomatis dilewati tanpa menyimpan jawaban.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 text-[#FF6B8B] mt-0.5" />
              <span>
                Jika halaman ujian ditinggalkan atau diminimalkan lalu dibuka kembali, waktu dikurangi 10 menit.
              </span>
            </div>
          </div>

          <label className="mb-5 flex items-start gap-3 border-2 border-black p-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={rulesAccepted}
              onChange={(event) => setRulesAccepted(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-black"
            />
            <span>Saya telah memahami aturan tes.</span>
          </label>

          <button
            type="button"
            onClick={handleStartTest}
            disabled={!rulesAccepted}
            className="w-full bg-[#FFE600] text-black border-3 border-black py-4 font-black text-base uppercase tracking-wider shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Mulai</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. TEST PAGE                                                 */}
      {/* ============================================================ */}
      {step === 'test' && questions.length > 0 && (
        <div className="w-full max-w-lg">
          {errorMessage && (
            <div className="mb-4 bg-[#FF6B8B] border-2 border-black p-3 font-bold text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {/* Sticky Header: Timer & Status */}
          <div className="sticky top-3 z-30 flex items-center justify-between bg-white border-3 border-black p-3 mb-4 shadow-[4px_4px_0px_#000]">
            <div className="font-mono font-black text-xs bg-black text-white px-2.5 py-1 uppercase">
              SOAL {currentIndex + 1} / {questions.length}
            </div>
            <Timer seconds={timeLeft} />
          </div>

          {questionCountdown !== null && (
            <div
              className="mb-4 flex items-center justify-center gap-3 border-3 border-black bg-[#FF6B8B] p-3 font-black uppercase shadow-[4px_4px_0px_#000] animate-pulse"
              role="timer"
              aria-live="assertive"
              aria-label={`Sisa ${questionCountdown} detik untuk menjawab`}
            >
              <span className="text-xs">Segera jawab</span>
              <span className="min-w-10 animate-bounce text-center font-mono text-3xl leading-none">
                {questionCountdown}
              </span>
              <span className="text-xs">detik</span>
            </div>
          )}

          {/* Kartu Soal */}
          <QuestionCard
            question={questions[currentIndex]}
            answers={answers.filter((a) => a.question_id === questions[currentIndex].question_id)}
            currentIndex={currentIndex}
            totalQuestions={questions.length}
            selectedAnswerId={selectedAnswers[questions[currentIndex].question_id]}
            onSelectAnswer={handleSelectAnswer}
            onNext={handleNextQuestion}
            isLast={currentIndex === questions.length - 1}
            submitting={submitting}
          />
        </div>
      )}

      {step === 'test' && hiddenDuringTest && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black text-center text-white"
          aria-hidden="true"
        >
          <span className="px-6 text-lg font-black uppercase tracking-widest">
            Ujian dijeda
          </span>
        </div>
      )}

      {step === 'test' && violationNoticeOpen && (
        <div
          className="fixed inset-0 z-[100] flex h-screen w-screen items-center justify-center bg-black/75 p-4"
          onClick={() => setViolationNoticeOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="violation-dialog-title"
            aria-describedby="violation-dialog-description"
            className="w-full max-w-md border-4 border-black bg-[#FFFDF0] p-6 text-center shadow-[8px_8px_0px_#000]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border-3 border-black bg-[#FFE600] shadow-[3px_3px_0px_#000]">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 id="violation-dialog-title" className="mb-3 text-xl font-black uppercase">
              Peringatan Pelanggaran
            </h2>
            <p id="violation-dialog-description" className="mb-5 text-sm font-bold">
              Halaman ujian telah ditinggalkan. Penalti 10 menit telah diterapkan.
            </p>
            <p className="text-xs font-bold text-neutral-600">Peringatan ini akan tertutup otomatis.</p>
          </div>
        </div>
      )}

      {duplicateWarningOpen && (
        <div
          className="fixed inset-0 z-[100] flex h-screen w-screen items-center justify-center bg-black/75 p-4"
          onClick={() => setDuplicateWarningOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="duplicate-dialog-title"
            aria-describedby="duplicate-dialog-description"
            className="w-full max-w-md border-4 border-black bg-[#FFFDF0] p-6 text-center shadow-[8px_8px_0px_#000]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border-3 border-black bg-[#FF6B8B] shadow-[3px_3px_0px_#000]">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 id="duplicate-dialog-title" className="mb-3 text-xl font-black uppercase">
              Pendaftaran Ditolak
            </h2>
            <p id="duplicate-dialog-description" className="mb-5 text-sm font-bold">
              {duplicateWarningMessage}
            </p>
            <button
              type="button"
              onClick={() => setDuplicateWarningOpen(false)}
              className="w-full border-3 border-black bg-[#52FFA8] px-5 py-3 font-black uppercase shadow-[4px_4px_0px_#000] transition-all hover:bg-[#38e890] active:translate-x-1 active:translate-y-1 active:shadow-none"
            >
              BAIK
            </button>
            <p className="mt-3 text-xs font-bold text-neutral-600">
              Klik area di luar popup atau tombol BAIK untuk menutup.
            </p>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. FINISHED PAGE                                             */}
      {/* ============================================================ */}
      {step === 'finished' && (
        <div className="w-full max-w-md bg-white border-4 border-black p-6 md:p-8 text-center shadow-[6px_6px_0px_#000]">
          <div className="w-16 h-16 bg-[#52FFA8] border-3 border-black rounded-full flex items-center justify-center mx-auto mb-4 shadow-[3px_3px_0px_#000]">
            <CheckCircle2 className="w-10 h-10 text-black stroke-[2.5]" />
          </div>

          <h1 className="text-2xl font-black uppercase tracking-tight mb-2">Test Selesai!</h1>
          <p className="text-xs md:text-sm font-bold text-neutral-700 leading-relaxed mb-6">
            Ujian telah ditutup dan jawaban tersimpan di PostgreSQL.
          </p>

          <div className="mb-4 border-2 border-black bg-[#FFFDF0] p-3.5 text-left">
            <span className="block text-xs font-black uppercase text-neutral-500">Nama Peserta</span>
            <span className="font-bold">{form.nama_lengkap}</span>
          </div>

          <div className="bg-[#FFFDF0] border-2 border-black p-3.5 font-mono text-xs font-black uppercase flex items-center justify-between mb-4">
            <span className="text-neutral-500">ID Peserta:</span>
            <span className="bg-yellow-200 border border-black px-2 py-0.5">{form.user_id}</span>
          </div>

          <div className="bg-[#FFFDF0] border-2 border-black p-3.5 font-mono text-xs font-black uppercase flex items-center justify-between">
            <span className="text-neutral-500">Total Soal Terjawab:</span>
            <span className="bg-[#52FFA8] border border-black px-2 py-0.5">
              {Object.keys(selectedAnswers).length} / {questions.length}
            </span>
          </div>

          <div className={`mt-4 border-2 border-black p-4 text-left ${
            finalScore !== null && Number.isFinite(Number(finalScore))
              ? Number(finalScore) >= 75
                ? 'bg-[#52FFA8]'
                : 'bg-[#FF6B8B]'
              : 'bg-[#FFE600]'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-black uppercase">Final Score</span>
              {finalScore !== null ? (
                Number.isFinite(Number(finalScore)) ? (
                  <div className="flex items-center gap-2">
                    <span className="border-2 border-black bg-white px-3 py-1 font-mono text-lg font-black">
                      {finalScore}
                    </span>
                    <span className="border-2 border-black bg-white px-2 py-1 font-black">
                      {Number(finalScore) >= 75 ? 'LULUS' : 'GAGAL'}
                    </span>
                  </div>
                ) : (
                  <span className="text-right text-xs font-bold">Nilai belum tersedia.</span>
                )
              ) : (
                <span className="text-right text-xs font-bold">
                  {scorePending ? 'Nilai sedang dihitung...' : 'Nilai belum tersedia.'}
                </span>
              )}
            </div>
            {scorePending && (
              <p className="mt-2 text-xs font-bold">
                Halaman ini memeriksa nilai secara otomatis. Silakan tunggu sebentar.
              </p>
            )}
          </div>

          <div className="mt-4">
            {pdfStatus === 'ready' && pdfLink ? (
              <a
                href={pdfLink}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="flex w-full items-center justify-center gap-2 border-3 border-black bg-[#00F0FF] px-4 py-3 font-black uppercase shadow-[4px_4px_0px_#000]"
              >
                <FileCheck2 className="h-5 w-5" />
                Download Hasil PDF
              </a>
            ) : pdfStatus === 'error' ? (
              <div className="space-y-3">
                <p className="border-2 border-black bg-[#FF6B8B] p-3 text-left text-xs font-bold">{pdfError}</p>
                <button
                  type="button"
                  onClick={() => void handleCreatePdf()}
                  className="w-full border-3 border-black bg-[#FFE600] px-4 py-3 font-black uppercase shadow-[4px_4px_0px_#000]"
                >
                  Coba Buat PDF Lagi
                </button>
              </div>
            ) : (
              <p className="border-2 border-black bg-[#FFFDF0] p-3 text-sm font-bold">
                {pdfStatus === 'idle' ? 'Menyiapkan hasil PDF...' : 'Membuat dan menyimpan PDF hasil tes...'}
              </p>
            )}
          </div>
        </div>
      )}
      {step === 'finished' && pdfDocument && (
        <iframe
          ref={pdfFrameRef}
          srcDoc={pdfDocument}
          title="Pratinjau hasil tes untuk PDF"
          sandbox="allow-same-origin"
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => {
            if (pdfStatus === 'pending') void handleCreatePdf();
          }}
          className="pointer-events-none fixed left-[-10000px] top-0 h-[1123px] w-[794px] border-0"
        />
      )}
    </div>
  );
}