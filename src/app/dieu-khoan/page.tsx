'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BrandLogo, ThemeToggle } from '@/components/common';
import { PublicNavLinks } from '@/components/layout/PublicNavLinks';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu';
import { FooterLinksSection } from '@/features/jobs/components/FooterLinksSection';
import { authStorage } from '@/core/storage/auth.storage';
import { User } from '@/types/common';

interface AiTermsState {
  policyVersion: string;
  title: string;
  contentText: string;
  fullDocumentText?: string;
  updatedAt?: string;
}

const DEFAULT_TERMS: AiTermsState = {
  policyVersion: 'v3.4',
  title: 'Điều khoản sử dụng Trí tuệ nhân tạo (AI) & Bảo mật dữ liệu CV',
  contentText:
    '• Mục đích xử lý: Đọc nội dung CV, bóc tách kỹ năng/kinh nghiệm và chấm điểm gợi ý việc làm phù hợp.\n' +
    '• Phạm vi dữ liệu & Đối tác AI: Chỉ gửi nội dung chuyên môn tới đối tác AI (Google Gemini / OpenAI); hệ thống lọc ẩn thông tin định danh nhạy cảm (SĐT, số CCCD, địa chỉ nhà riêng) trong phạm vi kỹ thuật phù hợp.\n' +
    '• Cam kết bảo mật: Không sử dụng dữ liệu CV của bạn để quảng cáo hay huấn luyện mô hình AI.\n' +
    '• Giá trị tham khảo & Quyền rút lại: Kết quả AI chỉ mang tính tham khảo; bạn có thể rút lại sự đồng ý bất kỳ lúc nào mà vẫn dùng được đầy đủ tính năng tìm việc thường.',
};

export default function DieuKhoanPage() {
  const [user, setUser] = useState<User | null>(null);
  const [terms, setTerms] = useState<AiTermsState>(DEFAULT_TERMS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(authStorage.getUser());
    let active = true;

    const loadTerms = async () => {
      try {
        const res = await fetch('/api/admin/governance', { cache: 'no-store' });
        const json = await res.json();
        if (active && json?.success && json.data?.aiTermsConfig) {
          const cfg = json.data.aiTermsConfig;
          setTerms({
            policyVersion: cfg.policyVersion || DEFAULT_TERMS.policyVersion,
            title: cfg.title || DEFAULT_TERMS.title,
            contentText: cfg.contentText || DEFAULT_TERMS.contentText,
            fullDocumentText: cfg.fullDocumentText || '',
            updatedAt: cfg.updatedAt,
          });
        }
      } catch {
        // Giữ nội dung mặc định nếu không kết nối được API
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTerms();
    return () => {
      active = false;
    };
  }, []);

  const displayText = terms.fullDocumentText?.trim()
    ? terms.fullDocumentText
    : terms.contentText;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      {/* ── TOP NAVIGATION ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <BrandLogo variant="candidate" subtitle="Điều Khoản & Bảo Mật" />
            <PublicNavLinks />
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle showLabel={false} />
            <UserAccountMenu
              loginRedirectPath="/dieu-khoan"
              userOverride={user}
              onLogoutComplete={() => setUser(null)}
            />
          </div>
        </div>

        <div className="xl:hidden px-3 pb-2 pt-0.5 border-t border-gray-100/70 dark:border-slate-800/70 flex items-center justify-center">
          <PublicNavLinks mobileVariant />
        </div>
      </nav>

      {/* ── CONTENT ── */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-sm p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 dark:bg-pink-950/50 border border-pink-200 dark:border-pink-800/60 text-pink-700 dark:text-pink-300 text-xs font-bold">
                Phiên bản {terms.policyVersion}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                {terms.title}
              </h1>
              {terms.updatedAt && (
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  Cập nhật lần cuối:{' '}
                  {new Date(terms.updatedAt).toLocaleString('vi-VN')}
                </p>
              )}
            </div>

            <Link
              href="/goi-y-ai"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-900 text-white hover:bg-pink-600 dark:bg-pink-600 dark:hover:bg-pink-500 transition-colors"
            >
              Đi tới Gợi ý việc làm AI →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse py-4">
              <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-full" />
              <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-5/6" />
              <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded w-2/3" />
            </div>
          ) : (
            <div className="rounded-2xl bg-gray-50 dark:bg-slate-950/70 border border-gray-200 dark:border-slate-800 p-5 sm:p-6 text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {displayText}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-gray-500 dark:text-slate-400">
            <span>
              Bạn có thể xem lại toàn bộ điều khoản này bất kỳ lúc nào tại chân trang.
            </span>
            <Link
              href="/tim-viec"
              className="font-bold text-pink-600 dark:text-pink-400 hover:underline"
            >
              ← Quay lại tìm việc
            </Link>
          </div>
        </div>

        <FooterLinksSection />
      </main>
    </div>
  );
}
