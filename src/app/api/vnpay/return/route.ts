import { NextResponse } from 'next/server';
import { getVnpayConfig, verifyVnpReturnParams, popVnpayPendingOrder } from '@/lib/vnpay/vnpay';
import { createVipTransaction } from '@/lib/vip/transactionsStore';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

const VNP_ERROR_MESSAGES: Record<string, string> = {
  '24': 'Khách hàng hủy giao dịch trên cổng VNPAY.',
  '51': 'Tài khoản thẻ không đủ số dư để thực hiện giao dịch VNPAY.',
  '11': 'Đã hết hạn chờ thanh toán trên cổng VNPAY.',
  '12': 'Thẻ / Tài khoản bị khóa trên cổng VNPAY.',
  '13': 'Nhập sai mật khẩu xác thực giao dịch (OTP).',
  '97': 'Chữ ký bảo mật VNPAY (vnp_SecureHash) không hợp lệ.',
};

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const cfg = getVnpayConfig(reqUrl.origin);
  const verified = verifyVnpReturnParams(reqUrl.searchParams, cfg.hashSecret);

  const pending = verified.txnRef ? popVnpayPendingOrder(verified.txnRef) : undefined;
  const orderInfo = reqUrl.searchParams.get('vnp_OrderInfo') || '';
  const emailMatch = orderInfo.match(/cho\s+([^\s]+@[^\s]+)/i);
  const pkgMatch = orderInfo.match(/VIP\s+([^\s]+)\s+cho/i);

  const userEmail = pending?.userEmail || (emailMatch ? emailMatch[1] : 'recruiter@tuyendungviet.vn');
  const packageId = pending?.packageId || (pkgMatch ? pkgMatch[1] : 'VIP_MONTHLY_30D');
  const packageName = pending?.packageName || packageId;
  const finalPrice = pending?.finalPrice || verified.amountVnd;

  const isSuccess = verified.valid && verified.responseCode === '00';
  const failureReason = !verified.valid
    ? VNP_ERROR_MESSAGES['97']
    : VNP_ERROR_MESSAGES[verified.responseCode] || `Giao dịch VNPAY thất bại (Mã lỗi: ${verified.responseCode})`;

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
    paymentMethod: 'vnpay',
    simulateFailure: !isSuccess,
    note: isSuccess
      ? `VNPAY Sandbox (${verified.bankCode}) · Mã VNP: ${verified.transactionNo || verified.txnRef}${pending?.note ? ` | ${pending.note}` : ''}`
      : `VNPAY lỗi [${verified.responseCode}]: ${failureReason}`,
  });

  if (!isSuccess) {
    pushNotification({
      title: `🚨 [VNPAY Lỗi ${verified.responseCode}] Rủi ro ${transaction.riskScore}/100 (${transaction.transactionCode})`,
      message: `${userEmail} thanh toán ${packageName} (${finalPrice.toLocaleString('vi-VN')}đ) qua VNPAY thất bại: ${failureReason}`,
      type: 'system',
      link: '/admin-vip-risks',
    });
  } else if (transaction.riskLevel === 'HIGH') {
    pushNotification({
      title: `⚠️ Cảnh báo rủi ro cao VNPAY (${transaction.riskScore}/100) — ${transaction.transactionCode}`,
      message: `${userEmail} nạp ${finalPrice.toLocaleString('vi-VN')}đ qua VNPAY: ${transaction.riskReasons.join('; ')}`,
      type: 'system',
      link: '/admin-vip-risks',
    });
  }

  const redirectUrl = new URL('/goi-vip', reqUrl.origin);
  redirectUrl.searchParams.set('vnp_status', isSuccess ? 'success' : 'failed');
  redirectUrl.searchParams.set('tx', transaction.transactionCode);
  redirectUrl.searchParams.set('pkg', packageName);
  redirectUrl.searchParams.set('cycle', pending?.cycleLabel || '30 ngày');
  redirectUrl.searchParams.set('amount', String(finalPrice));
  redirectUrl.searchParams.set('code', verified.valid ? verified.responseCode : '97');

  return NextResponse.redirect(redirectUrl);
}
