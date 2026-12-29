import { NextResponse } from 'next/server';
import {
  getVnpayConfig,
  formatVnpDate,
  buildSignedVnpUrl,
  saveVnpayPendingOrder,
} from '@/lib/vnpay/vnpay';
import {
  isPackagePaymentOpen,
  isPaymentMethodOpen,
  getLivePaymentGatewayConfig,
} from '@/lib/recruiter/packages';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userEmail = String(body?.userEmail || '').trim();
    const packageId = String(body?.packageId || '').trim();
    const packageName = String(body?.packageName || '').trim();
    const finalPrice = Math.max(0, Math.round(Number(body?.finalPrice || 0)));

    if (!userEmail || !packageId || !packageName || finalPrice <= 0) {
      return NextResponse.json(
        { success: false, message: 'Thông tin gói hoặc tài khoản không hợp lệ để tạo giao dịch VNPAY.' },
        { status: 400 }
      );
    }

    if (!isPackagePaymentOpen(packageId)) {
      return NextResponse.json(
        { success: false, message: 'Gói dịch vụ này hiện đang tạm đóng thanh toán bởi Quản trị viên.' },
        { status: 403 }
      );
    }

    if (!isPaymentMethodOpen('vnpay')) {
      return NextResponse.json(
        { success: false, message: 'Cổng thanh toán VNPAY hiện đang tạm đóng bảo trì bởi Quản trị viên.' },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const origin = url.origin;
    const cfg = getVnpayConfig(origin);
    const gwCfg = getLivePaymentGatewayConfig();

    const txnRef = `VNP${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;
    const bankCode = typeof body?.bankCode === 'string' ? body.bankCode.trim() : 'NCB';
    const ipAddr =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

    saveVnpayPendingOrder({
      txnRef,
      userEmail,
      userName: typeof body?.userName === 'string' ? body.userName : userEmail.split('@')[0],
      role: body?.role === 'Candidate' ? 'Candidate' : 'Recruiter',
      packageId,
      packageName,
      cycleLabel: String(body?.cycleLabel || '30 ngày'),
      originalPrice: Math.max(0, Math.round(Number(body?.originalPrice || finalPrice))),
      deductedFee: Math.max(0, Math.round(Number(body?.deductedFee || 0))),
      finalPrice,
      bankCode,
      note: typeof body?.note === 'string' ? body.note : '',
      createdAt: Date.now(),
    });

    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: gwCfg.vnpayTmnCode || cfg.tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: `Nap goi VIP ${packageId} cho ${userEmail}`,
      vnp_OrderType: 'other',
      vnp_Amount: finalPrice * 100,
      vnp_ReturnUrl: cfg.returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: formatVnpDate(new Date()),
    };

    if (bankCode) {
      vnpParams.vnp_BankCode = bankCode;
    }

    const paymentUrl = buildSignedVnpUrl(cfg.vnpUrl, vnpParams, cfg.hashSecret);

    return NextResponse.json({
      success: true,
      txnRef,
      mode: cfg.mode,
      paymentUrl,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Không thể khởi tạo cổng thanh toán VNPAY.' },
      { status: 400 }
    );
  }
}

/**
 * PUT: Dùng cho trang VNPAY Sandbox Demo nội bộ để ký chữ ký HMAC-SHA512 chuẩn
 * trước khi redirect về /api/vnpay/return (mô phỏng chính xác callback thật của VNPAY).
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const url = new URL(request.url);
    const cfg = getVnpayConfig(url.origin);

    const txnRef = String(body?.txnRef || '').trim();
    const amount = Math.max(0, Math.round(Number(body?.amount || 0)));
    const orderInfo = String(body?.orderInfo || 'Thanh toan VNPAY Sandbox');
    const bankCode = String(body?.bankCode || 'NCB');
    const responseCode = String(body?.responseCode || '00');

    if (!txnRef || amount <= 0) {
      return NextResponse.json({ success: false, message: 'Thiếu tham số giao dịch VNPAY.' }, { status: 400 });
    }

    const returnParams: Record<string, string | number> = {
      vnp_Amount: amount,
      vnp_BankCode: bankCode,
      vnp_BankTranNo: `VNP${Date.now().toString().slice(-7)}`,
      vnp_CardType: 'ATM',
      vnp_OrderInfo: orderInfo,
      vnp_PayDate: formatVnpDate(new Date()),
      vnp_ResponseCode: responseCode,
      vnp_TmnCode: cfg.tmnCode,
      vnp_TransactionNo: `${Math.floor(10000000 + Math.random() * 89999999)}`,
      vnp_TransactionStatus: responseCode,
      vnp_TxnRef: txnRef,
    };

    const callbackUrl = buildSignedVnpUrl(cfg.returnUrl, returnParams, cfg.hashSecret);
    return NextResponse.json({ success: true, callbackUrl });
  } catch {
    return NextResponse.json({ success: false, message: 'Lỗi ký dữ liệu phản hồi VNPAY.' }, { status: 400 });
  }
}
