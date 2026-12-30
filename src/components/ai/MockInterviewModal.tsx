'use client';

import React, { useState, useEffect, useRef } from 'react';

interface QuestionEval {
  question: string;
  score: number | null;
  status: 'answered' | 'unanswered';
  strength: string;
  suggestion: string;
}

interface EvaluationResult {
  overallScore: number;
  answeredCount?: number;
  totalQuestions?: number;
  summary: string;
  items: QuestionEval[];
  source: 'gemini' | 'fallback';
}

export interface MockInterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidateName?: string;
  cvName?: string;
  cvText?: string;
  jobTitle: string;
  jobRequirements?: string;
  detectedSkills?: string[];
}

export const MockInterviewModal: React.FC<MockInterviewModalProps> = ({
  isOpen,
  onClose,
  candidateName,
  cvName,
  cvText,
  jobTitle,
  jobRequirements,
  detectedSkills = [],
}) => {
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Web Speech API state
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listeningIdx, setListeningIdx] = useState<number | null>(null);
  const [speechLang, setSpeechLang] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [interimText, setInterimText] = useState<string>('');
  const recognitionRef = useRef<any>(null);
  const lastJobKeyRef = useRef<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setSpeechSupported(Boolean(SR));
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    recognitionRef.current = null;
    setListeningIdx(null);
    setInterimText('');
  };

  const generateQuestions = async (force = false) => {
    stopListening();
    if (!force && questions.length > 0) return;

    setQuestions([]);
    setAnswers({});
    setEvaluation(null);
    setErrorMsg(null);
    setLoadingQuestions(true);

    try {
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          candidateName,
          jobTitle,
          jobRequirements,
          detectedSkills,
          cvText,
        }),
      });
      const json = await res.json();
      if (Array.isArray(json?.questions) && json.questions.length > 0) {
        setQuestions(json.questions);
      } else {
        throw new Error('Empty questions');
      }
    } catch {
      setQuestions([
        `Hãy giới thiệu ngắn gọn kinh nghiệm nổi bật nhất trong CV của bạn phù hợp với vị trí ${jobTitle}?`,
        `Theo mô tả công việc của vị trí ${jobTitle}, bạn đã từng giải quyết bài toán kỹ thuật hoặc tình huống thực tế nào tương tự?`,
        `Với kỹ năng ${detectedSkills[0] || 'chuyên môn chính'}, bạn đảm bảo chất lượng, hiệu năng và xử lý sự cố ra sao?`,
        'Hãy kể về một lần yêu cầu thay đổi gấp sát deadline — bạn đã xử lý theo mô hình STAR (Tình huống, Nhiệm vụ, Hành động, Kết quả) như thế nào?',
        `Tại sao bạn muốn ứng tuyển vị trí ${jobTitle} và mục tiêu của bạn trong 1–2 năm tới là gì?`,
      ]);
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      return;
    }
    const key = `${jobTitle}::${cvName || ''}`;
    if (lastJobKeyRef.current !== key || questions.length === 0) {
      lastJobKeyRef.current = key;
      generateQuestions(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, jobTitle, cvName]);

  const toggleVoiceInput = (idx: number) => {
    if (listeningIdx === idx) {
      stopListening();
      return;
    }
    stopListening();

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setErrorMsg('Trình duyệt hiện tại chưa hỗ trợ nhận diện giọng nói. Vui lòng dùng Chrome/Edge hoặc nhập văn bản.');
      return;
    }

    setErrorMsg(null);
    const recognition = new SR();
    recognition.lang = speechLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk += transcript + ' ';
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk.trim()) {
        setAnswers((prev) => ({
          ...prev,
          [idx]: ((prev[idx] || '') + ' ' + finalChunk).trim(),
        }));
      }
      setInterimText(interimChunk);
    };

    recognition.onerror = () => {
      setErrorMsg('Không thể thu âm từ micro. Vui lòng kiểm tra quyền Micro trên trình duyệt.');
      stopListening();
    };

    recognition.onend = () => {
      setListeningIdx(null);
      setInterimText('');
    };

    recognitionRef.current = recognition;
    setListeningIdx(idx);
    recognition.start();
  };

  const handleEvaluate = async () => {
    stopListening();
    const payloadAnswers = questions.map((question, idx) => ({
      question,
      answer: answers[idx] || '',
    }));

    if (payloadAnswers.every((item) => !item.answer.trim())) {
      setErrorMsg('Vui lòng trả lời ít nhất 1 câu hỏi (bằng giọng nói hoặc gõ phím) trước khi chấm điểm.');
      return;
    }

    setEvaluating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          jobTitle,
          detectedSkills,
          answers: payloadAnswers,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || 'Không thể chấm điểm câu trả lời.');
        return;
      }
      setEvaluation(json);
    } catch {
      setErrorMsg('Lỗi kết nối khi chấm điểm phỏng vấn AI.');
    } finally {
      setEvaluating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-pink-100 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-pink-50/80 to-indigo-50/50 dark:from-slate-900 dark:to-slate-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-pink-100 dark:bg-rose-950/60 text-pink-700 dark:text-pink-300 text-[10px] font-extrabold uppercase">
                AI Mock Interview · STAR Model
              </span>
              {speechSupported && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  🎙️ Hỗ trợ Giọng nói (Web Speech)
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white truncate">
              Phỏng vấn thử: {jobTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              AI đối chiếu đồng thời <strong>CV {cvName || 'của bạn'}</strong> và <strong>JD vị trí này</strong> để đặt câu hỏi &amp; gợi ý STAR.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {speechSupported && (
              <select
                value={speechLang}
                onChange={(e) => setSpeechLang(e.target.value as 'vi-VN' | 'en-US')}
                aria-label="Ngôn ngữ nhận diện giọng nói"
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="vi-VN">🇻🇳 Tiếng Việt</option>
                <option value="en-US">🇺🇸 English</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => generateQuestions(true)}
              disabled={loadingQuestions || evaluating}
              className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 cursor-pointer disabled:opacity-50"
            >
              ↻ Đổi bộ câu hỏi
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {loadingQuestions ? (
            <div className="py-12 text-center space-y-2">
              <div className="inline-block w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                AI đang đọc CV &amp; JD để thiết kế 5 câu hỏi phỏng vấn sát thực tế...
              </p>
            </div>
          ) : (
            <>
              {questions.map((question, idx) => {
                const isListening = listeningIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl border space-y-2.5 transition-all ${
                      isListening
                        ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-400 dark:border-rose-700 ring-2 ring-rose-500/20'
                        : 'bg-gray-50/80 dark:bg-slate-800/60 border-gray-200/80 dark:border-slate-700/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white leading-relaxed flex-1">
                        <span className="text-rose-600 dark:text-rose-400 mr-1.5">Câu {idx + 1}:</span>
                        {question}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleVoiceInput(idx)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                          isListening
                            ? 'bg-rose-600 text-white animate-pulse shadow-sm'
                            : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-rose-400 hover:text-rose-600'
                        }`}
                      >
                        <span>{isListening ? '⏹️ Dừng thu âm' : '🎙️ Trả lời bằng giọng nói'}</span>
                      </button>
                    </div>

                    {isListening && (
                      <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-300 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                        <span>
                          Đang nghe ({speechLang === 'vi-VN' ? 'Tiếng Việt' : 'English'}):{' '}
                          <em className="text-gray-600 dark:text-slate-300">{interimText || 'Hãy nói câu trả lời của bạn...'}</em>
                        </span>
                      </div>
                    )}

                    <textarea
                      rows={3}
                      value={answers[idx] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [idx]: e.target.value,
                        }))
                      }
                      placeholder="Nhập hoặc nói câu trả lời theo mô hình STAR (Tình huống - Nhiệm vụ - Hành động - Kết quả)..."
                      className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-gray-800 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                    />
                  </div>
                );
              })}

              {evaluation && (
                <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Kết quả chấm điểm &amp; Gợi ý STAR
                      </span>
                      <p className="text-xs text-gray-700 dark:text-slate-200 mt-0.5">{evaluation.summary}</p>
                    </div>
                    <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 text-center">
                      <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                        {evaluation.overallScore}/100
                      </div>
                      <div className="text-[10px] font-semibold text-gray-500 dark:text-slate-400">
                        Điểm TB ({evaluation.answeredCount ?? evaluation.items.filter((i) => i.score !== null).length}/
                        {evaluation.totalQuestions ?? evaluation.items.length} câu đã trả lời)
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {evaluation.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-100 dark:border-slate-700 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold text-gray-900 dark:text-white">
                          <span>Câu {idx + 1}</span>
                          {item.status === 'unanswered' || item.score === null ? (
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 text-[11px] font-semibold">
                              Chưa trả lời
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400">{item.score}/100</span>
                          )}
                        </div>
                        <p className="text-emerald-700 dark:text-emerald-300">
                          <strong>Điểm mạnh:</strong> {item.strength}
                        </p>
                        <p className="text-amber-700 dark:text-amber-300">
                          <strong>Gợi ý trả lời (STAR):</strong> {item.suggestion}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5 bg-gray-50/70 dark:bg-slate-900">
          <button
            type="button"
            onClick={handleEvaluate}
            disabled={evaluating || loadingQuestions || questions.length === 0}
            className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold disabled:opacity-50"
          >
            {evaluating ? 'AI đang chấm điểm...' : '✨ Chấm điểm & Gợi ý STAR bằng AI'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer py-2.5 px-4 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-xs font-semibold hover:bg-white dark:hover:bg-slate-800"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
