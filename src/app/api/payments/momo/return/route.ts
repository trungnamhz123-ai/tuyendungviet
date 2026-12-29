import { NextResponse } from 'next/server';
import { getMomoConfig, hmacSha256, popWalletPendingOrder } from '@/lib/payments/gateways';
import { createVipTransaction } from '@/lib/vip/transactionsStore';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const sp = reqUrl.searchParams;
  const cfg = getMomoConfig(reqUrl.origin);

  const orderId = sp.get('orderId') || '';
  const requestId = sp.get('requestId') || '';
  const amount = Number(sp.get('amount') || '0');
  const resultCode = Number(sp.get('resultCode') || '99');
  const transId = sp.get('transId') || '';
  const receivedSig = sp.get('signature') || '';

  const rawSign = `accessKey=${cfg.accessKey}&amount=${amount}&orderId=${orderId}&requestId=${requestId}&resultCode=${resultCode}&transId=${transId}`;
  const expectedSig = hmacSha256(cfg.secretKey, rawSign);
  const validSig = Boolean(receivedSig) && receivedSig.toLowerCase() === expectedSig.toLowerCase();

  const pending = orderId ? popWalletPendingOrder(orderId) : undefined;
  const userEmail = pending?.userEmail || 'recruiter@tuyendungviet.vn';
  const packageId = pending?.packageId || 'VIP_MONTHLY_30D';
  const packageName = pending?.packageName || packageId;
  const finalPrice = pending?.finalPrice || amount;
  const isSuccess = validSig && resultCode === 0;

  const failureReason = !validSig
    ? 'Chữ ký HMAC-SHA256 MoMo không hợp lệ.'
    : resultCode === 1006
    ? 'Người dùng hủy thanh toán trên Ví MoMo.'
    : `Ví MoMo từ chối giao dịch (Mã lỗi: ${resultCode}).`;

  const { transaction } = await createVipTransaction({
    userEmail,
    userName: pending?.userName || userEmail.split('@')[0],
    role: pending?.role || 'Recruiter',
    packageId,
    packageName,
    cycleLabel: pending?.cycleLabel || '30 ngày',
    originalPrice: pending?.originalPrice || finalPrice,
    deductedFee: pending?.deductedFee || 0,
    finalPrice,
    paymentMethod: 'momo',
    simulateFailure: !isSuccess,
    note: isSuccess
      ? `MoMo Sandbox · TransID: ${transId}${pending?.note ? ` | ${pending.note}` : ''}`
      : `MoMo lỗi [${resultCode}]: ${failureReason}`,
  });

  if (!isSuccess) {
    pushNotification({
      title: `🚨 [MoMo Lỗi ${resultCode}] Rủi ro ${transaction.riskScore}/100 (${transaction.transactionCode})`,
      message: `${userEmail} thanh toán ${packageName} (${finalPrice.toLocaleString('vi-VN')}đ) qua MoMo thất bại: ${failureReason}`,
      type: 'system',
      link: '/admin-vip-risks',
    });
  }

  const redirectUrl = new URL('/goi-vip', reqUrl.origin);
  redirectUrl.searchParams.set('pay_provider', 'momo');
  redirectUrl.searchParams.set('pay_status', isSuccess ? 'success' : 'failed');
  redirectUrl.searchParams.set('tx', transaction.transactionCode);
  redirectUrl.searchParams.set('pkg', packageName);
  redirectUrl.searchParams.set('cycle', pending?.cycleLabel || '30 ngày');
  redirectUrl.searchParams.set('amount', String(finalPrice));
  redirectUrl.searchParams.set('code', String(resultCode));

  return NextResponse.redirect(redirectUrl);
}
