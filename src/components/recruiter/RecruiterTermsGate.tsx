'use client';

import React, { useEffect, useState } from 'react';
import { authStorage } from '@/core/storage/auth.storage';

interface RecruiterTermsConfigState {
  requireRecruiterConsent: boolean;
  policyVersion: string;
  title: string;
  contentText: string;
  checkboxLabel: string;
  fullDocumentText?: string;
}

const DEFAULT_RECRUITER_TERMS: RecruiterTermsConfigState = {
  requireRecruiterConsent: true,
  policyVersion: 'v1.0',
  title: 'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)',
  contentText:
    '• Tư cách & Xác thực doanh nghiệp: Nhà tuyển dụng cam kết cung cấp thông tin pháp lý (MST, ĐKKD, người đại diện) trung thực và chỉ hoạt động trong Cổng Nhà Tuyển Dụng.\n' +
    '• Chuẩn mực tin đăng & Chống thu phí trái phép: Tin tuyển dụng phải minh bạch, không phân biệt đối xử, nghiêm cấm thu phí của người lao động dưới mọi hình thức.\n' +
    '• Cam kết bảo mật hồ sơ ứng viên: Chỉ sử dụng hồ sơ và thông tin liên hệ ứng viên cho đúng mục đích tuyển dụng; nghiêm cấm mua bán, phát tán hoặc lưu trữ trái phép.\n' +
    '• Sử dụng AI & Gói dịch vụ: Kết quả AI hỗ trợ chỉ mang tính tham khảo; gói dịch vụ doanh nghiệp tách biệt hoàn toàn với ứng viên và áp dụng khấu trừ 100% phí dùng thử 7 ngày khi nâng cấp.',
  checkboxLabel:
    'Tôi đại diện hợp pháp cho Nhà tuyển dụng, đã đọc, hiểu và đồng ý toàn bộ Điều khoản tuyển dụng, Chính sách bảo vệ dữ liệu và Cam kết bảo mật hồ sơ ứng viên.',
};

export const RecruiterTermsGate: React.FC = () => {
  const [checkedConsent, setCheckedConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsConsent, setNeedsConsent] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [termsConfig, setTermsConfig] = useState<RecruiterTermsConfigState>(DEFAULT_RECRUITER_TERMS);

  useEffect(() => {
    const user = authStorage.getUser();
    if (!user?.email) return;
    setUserEmail(user.email);

    let active = true;
    const verifyConsent = async () => {
      try {
        const [govRes, profileRes] = await Promise.all([
          fetch('/api/admin/governance', { cache: 'no-store' }),
          fetch(`/api/profile?email=${encodeURIComponent(user.email)}`, { cache: 'no-store' }),
        ]);

        const govJson = await govRes.json();
        const profileJson = await profileRes.json();

        const cfg: RecruiterTermsConfigState = govJson?.data?.recruiterTermsConfig
          ? {
              requireRecruiterConsent: Boolean(govJson.data.recruiterTermsConfig.requireRecruiterConsent ?? true),
              policyVersion: String(govJson.data.recruiterTermsConfig.policyVersion || 'v1.0'),
              title: String(govJson.data.recruiterTermsConfig.title || DEFAULT_RECRUITER_TERMS.title),
              contentText: String(govJson.data.recruiterTermsConfig.contentText || DEFAULT_RECRUITER_TERMS.contentText),
              checkboxLabel: String(
                govJson.data.recruiterTermsConfig.checkboxLabel || DEFAULT_RECRUITER_TERMS.checkboxLabel
              ),
              fullDocumentText: String(govJson.data.recruiterTermsConfig.fullDocumentText || ''),
            }
          : DEFAULT_RECRUITER_TERMS;

        if (!active) return;
        setTermsConfig(cfg);

        if (!cfg.requireRecruiterConsent) {
          setNeedsConsent(false);
          return;
        }

        const consent = profileJson?.data?.recruiterTermsConsent;
        const isAcceptedCurrentVersion =
          Boolean(consent?.accepted) &&
          String(consent?.policyVersion || '') === String(cfg.policyVersion || 'v1.0');

        setNeedsConsent(!isAcceptedCurrentVersion);
      } catch {
        // Không chặn cứng nếu API tạm lỗi
      }
    };

    verifyConsent();
    return () => {
      active = false;
    };
  }, []);

  const handleConfirm = async () => {
    if (!checkedConsent || !userEmail) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          recruiterTermsConsent: {
            accepted: true,
            policyVersion: termsConfig.policyVersion || 'v1.0',
          },
        }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setNeedsConsent(false);
      } else {
        setErrorMsg(json?.message || 'Không thể lưu xác nhận điều khoản. Vui lòng thử lại.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ khi lưu xác nhận.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!needsConsent) return null;

  const fullText = termsConfig.fullDocumentText?.trim()
    ? termsConfig.fullDocumentText
    : termsConfig.contentText;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-pink-200 dark:border-slate-800 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 bg-gradient-to-r from-pink-50/80 to-indigo-50/60 dark:from-slate-900 dark:to-slate-900">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
              Cổng Nhà Tuyển Dụng · Phiên bản {termsConfig.policyVersion}
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            {termsConfig.title}
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
            Vui lòng đọc toàn bộ điều khoản tuyển dụng, bảo vệ dữ liệu cá nhân và cam kết bảo mật hồ sơ ứng viên trước khi tiếp tục sử dụng Cổng Nhà Tuyển Dụng.
          </p>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <div className="rounded-2xl bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 p-4 sm:p-5 text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap max-h-[45vh] overflow-y-auto">
            {fullText}
          </div>

          <label className="mt-4 flex items-start gap-3 p-3.5 rounded-2xl bg-pink-50/60 dark:bg-rose-950/30 border border-pink-200/80 dark:border-rose-900/50 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedConsent}
              onChange={(e) => setCheckedConsent(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-pink-600 cursor-pointer shrink-0"
            />
            <span className="text-xs font-semibold text-gray-800 dark:text-slate-200 leading-relaxed">
              {termsConfig.checkboxLabel}
            </span>
          </label>

          {errorMsg && (
            <p className="mt-3 text-xs font-semibold text-red-600 dark:text-red-400">{errorMsg}</p>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-gray-50/70 dark:bg-slate-900">
          <button
            type="button"
            disabled={!checkedConsent || submitting}
            onClick={handleConfirm}
            className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? 'Đang xác nhận...' : 'Xác nhận & Tiếp tục sử dụng Cổng NTD'}
          </button>
        </div>
      </div>
    </div>
  );
};
