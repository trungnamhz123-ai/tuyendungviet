import { NextResponse } from 'next/server';
import {
  getMomoConfig,
  signMomoRequest,
  saveWalletPendingOrder,
  hmacSha256,
} from '@/lib/payments/gateways';
import { isPackagePaymentOpen, isPaymentMethodOpen } from '@/lib/recruiter/packages';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userEmail = String(body?.userEmail || '').trim();
    const packageId = String(body?.packageId || '').trim();
    const packageName = String(body?.packageName || '').trim();
    const finalPrice = Math.max(0, Math.round(Number(body?.finalPrice || 0)));

    if (!userEmail || !packageId || !packageName || finalPrice <= 0) {
      return NextResponse.json({ success: false, message: 'Thông tin thanh toán MoMo không hợp lệ.' }, { status: 400 });
    }
    if (!isPackagePaymentOpen(packageId)) {
      return NextResponse.json({ success: false, message: 'Gói này đang tạm đóng thanh toán bởi QTV.' }, { status: 403 });
    }
    if (!isPaymentMethodOpen('momo')) {
      return NextResponse.json({ success: false, message: 'Cổng Ví MoMo đang tạm đóng bảo trì bởi QTV.' }, { status: 403 });
    }

    const origin = new URL(request.url).origin;
    const cfg = getMomoConfig(origin);
    const orderId = `MOMO${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;
    const requestId = `REQ${Date.now()}`;
    const orderInfo = `Nap goi VIP ${packageId} cho ${userEmail}`;
    const extraData = '';

    saveWalletPendingOrder({
      provider: 'momo',
      orderId,
      requestId,
      userEmail,
      userName: typeof body?.userName === 'string' ? body.userName : userEmail.split('@')[0],
      role: body?.role === 'Candidate' ? 'Candidate' : 'Recruiter',
      packageId,
      packageName,
      cycleLabel: String(body?.cycleLabel || '30 ngày'),
      originalPrice: Math.max(0, Math.round(Number(body?.originalPrice || finalPrice))),
      deductedFee: Math.max(0, Math.round(Number(body?.deductedFee || 0))),
      finalPrice,
      note: typeof body?.note === 'string' ? body.note : '',
      createdAt: Date.now(),
    });

    const signature = signMomoRequest({
      accessKey: cfg.accessKey,
      amount: finalPrice,
      extraData,
      ipnUrl: cfg.ipnUrl,
      orderId,
      orderInfo,
      partnerCode: cfg.partnerCode,
      redirectUrl: cfg.redirectUrl,
      requestId,
      requestType: 'captureWallet',
      secretKey: cfg.secretKey,
    });

    if (cfg.useRemote) {
      const momoRes = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerCode: cfg.partnerCode,
          accessKey: cfg.accessKey,
          requestId,
          amount: finalPrice,
          orderId,
          orderInfo,
          redirectUrl: cfg.redirectUrl,
          ipnUrl: cfg.ipnUrl,
          extraData,
          requestType: 'captureWallet',
          signature,
          lang: 'vi',
        }),
      });
      const momoJson = await momoRes.json();
      if (momoJson?.payUrl) {
        return NextResponse.json({ success: true, orderId, mode: 'remote_sandbox', paymentUrl: momoJson.payUrl });
      }
    }

    const demoUrl = new URL(`${origin}/thanh-toan/cong-demo`);
    demoUrl.searchParams.set('provider', 'momo');
    demoUrl.searchParams.set('orderId', orderId);
    demoUrl.searchParams.set('requestId', requestId);
    demoUrl.searchParams.set('amount', String(finalPrice));
    demoUrl.searchParams.set('orderInfo', orderInfo);
    demoUrl.searchParams.set('signature', signature);

    return NextResponse.json({
      success: true,
      orderId,
      mode: 'local_sandbox_demo',
      paymentUrl: demoUrl.toString(),
    });
  } catch {
    return NextResponse.json({ success: false, message: 'Lỗi khởi tạo cổng MoMo.' }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const origin = new URL(request.url).origin;
    const cfg = getMomoConfig(origin);

    const orderId = String(body?.orderId || '');
    const requestId = String(body?.requestId || '');
    const amount = Number(body?.amount || 0);
    const resultCode = Number(body?.resultCode ?? 0);
    const orderInfo = String(body?.orderInfo || '');
    const transId = `${Math.floor(100000000 + Math.random() * 899999999)}`;

    const rawSign = `accessKey=${cfg.accessKey}&amount=${amount}&orderId=${orderId}&requestId=${requestId}&resultCode=${resultCode}&transId=${transId}`;
    const signature = hmacSha256(cfg.secretKey, rawSign);

    const cbUrl = new URL(cfg.redirectUrl);
    cbUrl.searchParams.set('orderId', orderId);
    cbUrl.searchParams.set('requestId', requestId);
    cbUrl.searchParams.set('amount', String(amount));
    cbUrl.searchParams.set('resultCode', String(resultCode));
    cbUrl.searchParams.set('transId', transId);
    cbUrl.searchParams.set('orderInfo', orderInfo);
    cbUrl.searchParams.set('signature', signature);

    return NextResponse.json({ success: true, callbackUrl: cbUrl.toString() });
  } catch {
    return NextResponse.json({ success: false, message: 'Lỗi ký callback MoMo.' }, { status: 400 });
  }
}
