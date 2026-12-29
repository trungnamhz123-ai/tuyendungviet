import { NextResponse } from 'next/server';
import { getZalopayConfig, hmacSha256, popWalletPendingOrder } from '@/lib/payments/gateways';
import { createVipTransaction } from '@/lib/vip/transactionsStore';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const sp = reqUrl.searchParams;
  const cfg = getZalopayConfig(reqUrl.origin);

  const apptransid = sp.get('apptransid') || '';
  const amount = Number(sp.get('amount') || '0');
  const status = Number(sp.get('status') || '-1');
  const receivedChecksum = sp.get('checksum') || '';

  const expectedChecksum = hmacSha256(cfg.key2, `${cfg.appId}|${apptransid}|${amount}|${status}`);
  const validSig = Boolean(receivedChecksum) && receivedChecksum.toLowerCase() === expectedChecksum.toLowerCase();

  const pending = apptransid ? popWalletPendingOrder(apptransid) : undefined;
  const userEmail = pending?.userEmail || 'recruiter@tuyendungviet.vn';
  const packageId = pending?.packageId || 'VIP_MONTHLY_30D';
  const packageName = pending?.packageName || packageId;
  const finalPrice = pending?.finalPrice || amount;
  const isSuccess = validSig && status === 1;

  const failureReason = !validSig
    ? 'Chữ ký MAC ZaloPay không hợp lệ.'
    : status === -49
    ? 'Người dùng hủy giao dịch trên ZaloPay.'
    : `ZaloPay báo lỗi giao dịch (Mã lỗi: ${status}).`;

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
    paymentMethod: 'zalopay',
    simulateFailure: !isSuccess,
    note: isSuccess
      ? `ZaloPay Sandbox · AppTransID: ${apptransid}${pending?.note ? ` | ${pending.note}` : ''}`
      : `ZaloPay lỗi [${status}]: ${failureReason}`,
  });

  if (!isSuccess) {
    pushNotification({
      title: `🚨 [ZaloPay Lỗi ${status}] Rủi ro ${transaction.riskScore}/100 (${transaction.transactionCode})`,
      message: `${userEmail} thanh toán ${packageName} (${finalPrice.toLocaleString('vi-VN')}đ) qua ZaloPay thất bại: ${failureReason}`,
      type: 'system',
      link: '/admin-vip-risks',
    });
  }

  const redirectUrl = new URL('/goi-vip', reqUrl.origin);
  redirectUrl.searchParams.set('pay_provider', 'zalopay');
  redirectUrl.searchParams.set('pay_status', isSuccess ? 'success' : 'failed');
  redirectUrl.searchParams.set('tx', transaction.transactionCode);
  redirectUrl.searchParams.set('pkg', packageName);
  redirectUrl.searchParams.set('cycle', pending?.cycleLabel || '30 ngày');
  redirectUrl.searchParams.set('amount', String(finalPrice));
  redirectUrl.searchParams.set('code', String(status));

  return NextResponse.redirect(redirectUrl);
}
