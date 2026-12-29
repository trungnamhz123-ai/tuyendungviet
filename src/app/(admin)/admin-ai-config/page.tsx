'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AiGovernanceConfig } from '@/lib/recruiter/packages';

export default function AdminAiConfigPage() {
  const [aiWeight, setAiWeight] = useState(0.7);
  const [pkgWeight, setPkgWeight] = useState(0.3);
  const [minThreshold, setMinThreshold] = useState(40);
  const [vipMinThreshold, setVipMinThreshold] = useState(40);
  const [aiTemperature, setAiTemperature] = useState(0.6);
  const [maxReplySentences, setMaxReplySentences] = useState(5);
  const [enableStrictGuardrail, setEnableStrictGuardrail] = useState(true);
  const [enableAutoAdminHandoff, setEnableAutoAdminHandoff] = useState(true);
  const [enableTrialDeduction, setEnableTrialDeduction] = useState(true);
  const [customSystemPromptNote, setCustomSystemPromptNote] = useState('');
  const [configReason, setConfigReason] = useState('');
  const [banner, setBanner] = useState<{ status: string; summary: string; auditNote: string } | null>(null);

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/governance');
      const json = await res.json();
      if (json?.success && json.data?.aiRankingConfig) {
        const cfg = json.data.aiRankingConfig as AiGovernanceConfig;
        setAiWeight(cfg.aiScoreWeight);
        setPkgWeight(cfg.priorityWeightFactor);
        setMinThreshold(cfg.minMatchThreshold);
        setVipMinThreshold(cfg.vipMinMatchThreshold ?? cfg.minMatchThreshold);
        setAiTemperature(cfg.aiTemperature ?? 0.6);
        setMaxReplySentences(cfg.maxReplySentences ?? 5);
        setEnableStrictGuardrail(cfg.enableStrictGuardrail ?? true);
        setEnableAutoAdminHandoff(cfg.enableAutoAdminHandoff ?? true);
        setEnableTrialDeduction(cfg.enableTrialDeduction ?? true);
        setCustomSystemPromptNote(cfg.customSystemPromptNote ?? '');
      }
    } catch { }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_ai_config',
        aiScoreWeight: aiWeight,
        priorityWeightFactor: pkgWeight,
        minMatchThreshold: minThreshold,
        vipMinMatchThreshold: vipMinThreshold,
        aiTemperature,
        maxReplySentences,
        enableStrictGuardrail,
        enableAutoAdminHandoff,
        enableTrialDeduction,
        customSystemPromptNote,
        reason: configReason,
      }),
    });
    const json = await res.json();
    setBanner({
      status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
    if (json.success) setConfigReason('');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 shadow-sm">
        <span className="inline-block px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs rounded-full mb-2 border border-indigo-200 dark:border-indigo-800">
          AI ENGINE &amp; GUARDRAIL CONFIGURATION
        </span>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">
          Cấu hình Tham số AI &amp; Chính sách Guardrail
        </h1>
        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
          Điều chỉnh trọng số xếp hạng việc làm, ngưỡng lọc AI Match, độ sáng tạo và quy tắc bảo mật Chatbox AI.
        </p>
      </div>

      {banner && (
        <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 border border-slate-700 text-xs space-y-1">
          <div>
            <strong>Trạng thái:</strong>{' '}
            <span className="px-2 py-0.5 rounded bg-pink-600 text-white font-bold">{banner.status}</span>
          </div>
          <div><strong>Kết quả:</strong> {banner.summary}</div>
          {banner.auditNote && <div className="text-slate-300">{banner.auditNote}</div>}
        </div>
      )}

      <form
        onSubmit={handleSaveAiConfig}
        className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-5 shadow-sm"
      >
        <p className="text-xs text-gray-500 dark:text-slate-400">
          Công thức xếp hạng: <code>Final_Score = AI * {aiWeight} + Priority_Weight * 10 * {pkgWeight}</code>
        </p>

        {pkgWeight > 0.35 && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 font-medium">
            ⚠️ Cảnh báo cân bằng xếp hạng: Trọng số Gói dịch vụ ({pkgWeight}) đang vượt 0.35 — tin trả phí có thể đẩy lùi các việc làm phù hợp kỹ năng của ứng viên. Khuyến nghị giữ AI Match ≥ 0.65.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">Trọng số AI Match (tối thiểu 0.55)</label>
            <input
              type="number"
              step="0.05"
              min="0.55"
              max="1"
              value={aiWeight}
              onChange={(e) => {
                const raw = Number(e.target.value);
                const val = Math.min(1, Math.max(0.55, Number.isFinite(raw) ? raw : 0.7));
                setAiWeight(val);
                setPkgWeight(Number((1 - val).toFixed(2)));
              }}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Trọng số Gói dịch vụ (tối đa 0.45)</label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="0.45"
              value={pkgWeight}
              onChange={(e) => {
                const raw = Number(e.target.value);
                const val = Math.min(0.45, Math.max(0, Number.isFinite(raw) ? raw : 0.3));
                setPkgWeight(val);
                setAiWeight(Number((1 - val).toFixed(2)));
              }}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Ngưỡng lọc AI Match (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={minThreshold}
              onChange={(e) => setMinThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Ngưỡng đẩy tin VIP (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={vipMinThreshold}
              onChange={(e) => setVipMinThreshold(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Độ sáng tạo AI (0.0 – 1.0)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="1"
              value={aiTemperature}
              onChange={(e) => setAiTemperature(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Số câu tối đa / trả lời Chatbox</label>
            <input
              type="number"
              min="1"
              max="15"
              value={maxReplySentences}
              onChange={(e) => setMaxReplySentences(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2.5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={enableStrictGuardrail}
              onChange={(e) => setEnableStrictGuardrail(e.target.checked)}
              className="w-4 h-4 accent-pink-600 rounded"
            />
            <span>Bật Guardrail chống lộ System Prompt / DB / Dữ liệu nhạy cảm</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={enableAutoAdminHandoff}
              onChange={(e) => setEnableAutoAdminHandoff(e.target.checked)}
              className="w-4 h-4 accent-pink-600 rounded"
            />
            <span>Tự động chuyển tiếp QTV khi có khiếu nại / eKYC / lỗi thanh toán</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={enableTrialDeduction}
              onChange={(e) => setEnableTrialDeduction(e.target.checked)}
              className="w-4 h-4 accent-pink-600 rounded"
            />
            <span>Áp dụng khấu trừ 100% phí Trial khi nâng cấp gói tháng</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Ghi chú hướng dẫn bổ sung cho Trợ lý AI</label>
          <textarea
            rows={3}
            value={customSystemPromptNote}
            onChange={(e) => setCustomSystemPromptNote(e.target.value)}
            placeholder="VD: Thông báo ưu đãi hoặc lưu ý quy trình duyệt eKYC..."
            className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Lý do thay đổi (Bắt buộc cho Audit Log)</label>
          <input
            type="text"
            value={configReason}
            onChange={(e) => setConfigReason(e.target.value)}
            placeholder="VD: Tối ưu ngưỡng lọc ứng viên..."
            className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
          />
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold cursor-pointer"
        >
          Lưu cấu hình AI &amp; Ghi Audit Log
        </button>
      </form>
    </div>
  );
}
