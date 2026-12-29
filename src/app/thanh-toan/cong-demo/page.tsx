'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function WalletDemoContent() {
  const sp = useSearchParams();
  const provider = sp.get('provider') === 'zalopay' ? 'zalopay' : 'momo';
  const orderId = sp.get('orderId') || 'ORD000000';
  const requestId = sp.get('requestId') || '';
  const amount = Number(sp.get('amount') || '0');
  const orderInfo = sp.get('orderInfo') || 'Thanh toán gói VIP Tuyển Dụng Việt';
  const signature = sp.get('signature') || '';

  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(600);

  useEffect(() => {
    const t = setInterval(() => setCountdown((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const isMomo = provider === 'momo';

  const triggerReturn = async (code: number) => {
    setSubmitting(true);
    try {
      const endpoint = isMomo ? '/api/payments/momo/create' : '/api/payments/zalopay/create';
      const payload = isMomo
        ? { orderId, requestId, amount, orderInfo, resultCode: code }
        : { orderId, amount, status: code };
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json?.success && json.callbackUrl) {
        window.location.href = json.callbackUrl;
        return;
      }
      setSubmitting(false);
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col">
      <header
        className={`h-16 text-white shadow-md ${
          isMomo ? 'bg-[#a50064]' : 'bg-[#0068ff]'
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg font-black tracking-tight">
              {isMomo ? 'MoMo E-Wallet' : 'ZaloPay Gateway'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
              SANDBOX DEMO · HMAC-SHA256
            </span>
          </div>
          <span className="font-mono text-xs font-bold bg-black/20 px-3 py-1 rounded-lg">
            ⏱ {formatTimer(countdown)}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-3 text-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">Thông tin đơn hàng</div>
            <div className="text-base font-extrabold text-slate-900">Tuyển Dụng Việt</div>
            <div className="flex justify-between">
              <span className="text-slate-500">Mã đơn hàng:</span>
              <span className="font-mono font-bold">{orderId}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 shrink-0">Nội dung:</span>
              <span className="font-semibold text-right">{orderInfo}</span>
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
              <span className="font-bold">Tổng tiền:</span>
              <span className={`text-2xl font-black ${isMomo ? 'text-[#a50064]' : 'text-[#0068ff]'}`}>
                {amount.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-bold text-slate-400 uppercase">HMAC-SHA256 Signature</div>
              <div className="font-mono text-[10px] text-slate-600 break-all line-clamp-2">{signature}</div>
            </div>
          </div>

          <div className="md:col-span-7 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 text-center space-y-4 text-xs">
            <h1 className="text-base font-extrabold">
              Quét mã bằng ứng dụng {isMomo ? 'Ví MoMo' : 'ZaloPay / Zalo'}
            </h1>
            <div
              className={`inline-block p-4 rounded-2xl border-2 bg-white ${
                isMomo ? 'border-[#a50064]' : 'border-[#0068ff]'
              }`}
            >
              <img
                src={`https://img.vietqr.io/image/MB-0888999686-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
                  orderId
                )}&accountName=${isMomo ? 'MOMO%20SANDBOX' : 'ZALOPAY%20SANDBOX'}`}
                alt="QR Sandbox"
                className="w-44 h-44 object-contain mx-auto"
              />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => triggerReturn(isMomo ? 0 : 1)}
              className={`w-full py-3.5 rounded-xl text-white font-extrabold text-sm cursor-pointer disabled:opacity-50 ${
                isMomo ? 'bg-[#a50064] hover:bg-[#8c0054]' : 'bg-[#0068ff] hover:bg-[#0055d4]'
              }`}
            >
              {submitting
                ? 'Đang xác thực chữ ký & chuyển về Tuyển Dụng Việt...'
                : `✓ Giả lập Thanh Toán ${isMomo ? 'MoMo' : 'ZaloPay'} Thành Công`}
            </button>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerReturn(isMomo ? 1001 : -68)}
                className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] cursor-pointer"
              >
                ⚠️ Giả lập lỗi số dư
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => triggerReturn(isMomo ? 1006 : -49)}
                className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] cursor-pointer"
              >
                ✕ Hủy giao dịch
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CongDemoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Đang tải cổng thanh toán...</div>}>
      <WalletDemoContent />
    </Suspense>
  );
}
