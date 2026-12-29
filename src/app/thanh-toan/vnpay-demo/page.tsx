'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function VnpayDemoContent() {
  const searchParams = useSearchParams();
  const txnRef = searchParams.get('vnp_TxnRef') || 'VNP000000';
  const rawAmount = Number(searchParams.get('vnp_Amount') || '0');
  const amountVnd = Math.round(rawAmount / 100);
  const orderInfo = searchParams.get('vnp_OrderInfo') || 'Thanh toan goi VIP Tuyen Dung Viet';
  const tmnCode = searchParams.get('vnp_TmnCode') || 'TDVVNP01';
  const initialBank = searchParams.get('vnp_BankCode') || 'NCB';
  const secureHash = searchParams.get('vnp_SecureHash') || '';

  const [tab, setTab] = useState<'ncb' | 'qr'>('ncb');
  const [bankCode, setBankCode] = useState(initialBank || 'NCB');
  const [cardNumber, setCardNumber] = useState('9704198526191432198');
  const [cardHolder, setCardHolder] = useState('NGUYEN VAN A');
  const [issueDate, setIssueDate] = useState('07/15');
  const [step, setStep] = useState<'card' | 'otp'>('card');
  const [otp, setOtp] = useState('123456');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(900);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const fillOfficialSandboxCard = () => {
    setBankCode('NCB');
    setCardNumber('9704198526191432198');
    setCardHolder('NGUYEN VAN A');
    setIssueDate('07/15');
    setOtp('123456');
    setErrorMsg(null);
  };

  const triggerVnpayCallback = async (responseCode: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/vnpay/create-payment', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txnRef,
          amount: rawAmount,
          orderInfo,
          bankCode: tab === 'qr' ? 'VNPAYQR' : bankCode,
          responseCode,
        }),
      });
      const json = await res.json();
      if (json?.success && json.callbackUrl) {
        window.location.href = json.callbackUrl;
      } else {
        setErrorMsg(json?.message || 'Không thể ký callback phản hồi VNPAY.');
        setSubmitting(false);
      }
    } catch {
      setErrorMsg('Lỗi kết nối tới máy chủ xử lý VNPAY.');
      setSubmitting(false);
    }
  };

  const handleContinueToOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNumber.trim() || !cardHolder.trim() || !issueDate.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ Số thẻ, Tên chủ thẻ và Ngày phát hành.');
      return;
    }
    setErrorMsg(null);
    setStep('otp');
  };

  const handleConfirmOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim() !== '123456') {
      triggerVnpayCallback('13'); // Sai OTP
      return;
    }
    triggerVnpayCallback('00'); // Thành công
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-slate-900 font-sans flex flex-col">
      {/* VNPAY Official-style Sandbox Top Bar */}
      <header className="bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center font-black text-xl tracking-tight">
              <span className="text-[#ed1c24]">VN</span>
              <span className="text-[#005baa]">PAY</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-extrabold uppercase">
              SANDBOX DEMO v2.1.0
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-500 hidden sm:inline">Giao dịch hết hạn sau:</span>
            <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold">
              {formatTimer(countdown)}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Merchant & Order Info */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4 text-xs">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[11px] font-bold uppercase text-slate-400">Thông tin đơn hàng</span>
              <h1 className="text-base font-extrabold text-slate-900 mt-1">
                CÔNG TY CP TUYỂN DỤNG VIỆT
              </h1>
              <p className="text-[11px] text-slate-500 mt-0.5">Mã Website (vnp_TmnCode): {tmnCode}</p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Mã tham chiếu (vnp_TxnRef):</span>
                <span className="font-mono font-bold text-slate-900">{txnRef}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-slate-500 shrink-0">Nội dung thanh toán:</span>
                <span className="font-semibold text-right text-slate-800">{orderInfo}</span>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <span className="font-bold text-slate-700">Số tiền thanh toán:</span>
                <span className="text-2xl font-black text-[#005baa]">
                  {amountVnd.toLocaleString('vi-VN')} <span className="text-xs">VND</span>
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Chữ ký HMAC-SHA512 (vnp_SecureHash)</div>
              <div className="font-mono text-[10px] text-slate-600 break-all line-clamp-2">
                {secureHash || 'UNSIGNED_DEMO'}
              </div>
            </div>

            {/* Sandbox Test Card Helper */}
            <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#005baa]">🧪 Thẻ Test Chuẩn VNPAY Sandbox</span>
                <button
                  type="button"
                  onClick={fillOfficialSandboxCard}
                  className="px-2.5 py-1 rounded-lg bg-[#005baa] text-white text-[11px] font-bold cursor-pointer"
                >
                  Điền tự động
                </button>
              </div>
              <div className="font-mono text-[11px] text-slate-700 space-y-0.5">
                <div>• Ngân hàng: <strong>NCB</strong></div>
                <div>• Số thẻ: <strong>9704198526191432198</strong></div>
                <div>• Chủ thẻ: <strong>NGUYEN VAN A</strong> · Ngày PH: <strong>07/15</strong></div>
                <div>• Mã OTP mặc định: <strong>123456</strong></div>
              </div>
            </div>
          </div>

          {/* Right: Payment Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setTab('ncb');
                  setStep('card');
                }}
                className={`py-3.5 px-4 text-center cursor-pointer transition-colors ${
                  tab === 'ncb'
                    ? 'bg-[#005baa] text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                🏦 Thẻ nội địa &amp; Tài khoản (ATM)
              </button>
              <button
                type="button"
                onClick={() => setTab('qr')}
                className={`py-3.5 px-4 text-center cursor-pointer transition-colors ${
                  tab === 'qr'
                    ? 'bg-[#005baa] text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                📱 Quét mã VNPAY-QR
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {errorMsg}
                </div>
              )}

              {tab === 'ncb' ? (
                step === 'card' ? (
                  <form onSubmit={handleContinueToOtp} className="space-y-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Chọn ngân hàng thanh toán</label>
                      <div className="grid grid-cols-4 gap-2">
                        {['NCB', 'VIETCOMBANK', 'TECHCOMBANK', 'MBBANK', 'BIDV', 'ACB', 'VPBANK', 'TPBANK'].map(
                          (b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => setBankCode(b)}
                              className={`py-2 px-2 rounded-xl font-bold text-[11px] border cursor-pointer ${
                                bankCode === b
                                  ? 'bg-blue-50 border-2 border-[#005baa] text-[#005baa]'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              {b}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Số thẻ ({bankCode})</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="9704198526191432198"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Tên chủ thẻ (không dấu)</label>
                        <input
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                          placeholder="NGUYEN VAN A"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 uppercase font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Ngày phát hành (MM/YY)</label>
                        <input
                          type="text"
                          value={issueDate}
                          onChange={(e) => setIssueDate(e.target.value)}
                          placeholder="07/15"
                          maxLength={5}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 rounded-xl bg-[#005baa] hover:bg-[#004a8f] text-white font-extrabold text-sm cursor-pointer disabled:opacity-50"
                    >
                      Tiếp tục xác thực OTP →
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmOtp} className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1">
                      <div className="font-bold">Mã xác thực OTP đã gửi tới số điện thoại đăng ký thẻ {bankCode}</div>
                      <div className="text-[11px]">Nhập mã OTP Sandbox mặc định: <strong>123456</strong> (nhập khác để test lỗi sai OTP).</div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mã OTP xác thực giao dịch</label>
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full px-4 py-3 rounded-xl border-2 border-[#005baa] font-mono text-center text-lg tracking-widest font-black"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setStep('card')}
                        disabled={submitting}
                        className="px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
                      >
                        ← Quay lại
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 py-3 rounded-xl bg-[#005baa] hover:bg-[#004a8f] text-white font-extrabold text-sm cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? 'Đang xác thực & chuyển về Tuyển Dụng Việt...' : `Thanh toán ${amountVnd.toLocaleString('vi-VN')} VND`}
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <div className="text-center space-y-4 py-2">
                  <div className="inline-block p-4 rounded-2xl border-2 border-[#005baa] bg-white shadow-sm">
                    <div className="text-xs font-black mb-2">
                      <span className="text-[#ed1c24]">VNPAY</span>
                      <span className="text-[#005baa]">QR</span>
                    </div>
                    <img
                      src={`https://img.vietqr.io/image/MB-0888999686-compact2.png?amount=${amountVnd}&addInfo=${encodeURIComponent(
                        txnRef
                      )}&accountName=VNPAY%20SANDBOX`}
                      alt="VNPAY QR Sandbox"
                      className="w-44 h-44 object-contain mx-auto"
                    />
                  </div>
                  <p className="text-slate-600">
                    Quét mã trên ứng dụng Mobile Banking hoặc bấm xác nhận giả lập quét thành công bên dưới.
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => triggerVnpayCallback('00')}
                    className="w-full py-3.5 rounded-xl bg-[#005baa] hover:bg-[#004a8f] text-white font-extrabold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Đang xử lý...' : '✓ Giả lập Quét VNPAY-QR Thành Công (Code 00)'}
                  </button>
                </div>
              )}

              {/* Sandbox Failure & Cancel Simulation Controls */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase">
                  Công cụ kiểm thử kịch bản Sandbox (Test Dự báo Rủi ro &amp; Báo lỗi QTV)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => triggerVnpayCallback('51')}
                    className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                  >
                    ⚠️ Giả lập lỗi Không đủ số dư (Code 51)
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => triggerVnpayCallback('24')}
                    className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                  >
                    ✕ Hủy giao dịch &amp; Quay về (Code 24)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function VnpayDemoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Đang tải cổng thanh toán VNPAY Sandbox...</div>}>
      <VnpayDemoContent />
    </Suspense>
  );
}
