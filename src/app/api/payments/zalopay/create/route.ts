import { NextResponse } from 'next/server';
import {
  getZalopayConfig,
  signZalopayOrder,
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
      return NextResponse.json({ success: false, message: 'Thông tin thanh toán ZaloPay không hợp lệ.' }, { status: 400 });
    }
    if (!isPackagePaymentOpen(packageId)) {
      return NextResponse.json({ success: false, message: 'Gói này đang tạm đóng thanh toán bởi QTV.' }, { status: 403 });
    }
    if (!isPaymentMethodOpen('zalopay')) {
      return NextResponse.json({ success: false, message: 'Cổng ZaloPay đang tạm đóng bảo trì bởi QTV.' }, { status: 403 });
    }

    const origin = new URL(request.url).origin;
    const cfg = getZalopayConfig(origin);
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const appTransId = `${yy}${mm}${dd}_${Date.now().toString().slice(-6)}`;
    const appTime = Date.now();
    const embedData = JSON.stringify({ redirecturl: cfg.redirectUrl });
    const item = JSON.stringify([{ itemid: packageId, itemname: packageName, itemprice: finalPrice, itemquantity: 1 }]);

    saveWalletPendingOrder({
      provider: 'zalopay',
      orderId: appTransId,
      requestId: String(appTime),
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
      createdAt: appTime,
    });

    const mac = signZalopayOrder({
      appId: cfg.appId,
      appTransId,
      appUser: userEmail,
      amount: finalPrice,
      appTime,
      embedData,
      item,
      key1: cfg.key1,
    });

    if (cfg.useRemote) {
      const formBody = new URLSearchParams({
        app_id: String(cfg.appId),
        app_user: userEmail,
        app_time: String(appTime),
        amount: String(finalPrice),
        app_trans_id: appTransId,
        embed_data: embedData,
        item,
        description: `Tuyen Dung Viet - Thanh toan ${packageId}`,
        bank_code: 'zalopayapp',
        mac,
      });
      const zpRes = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody.toString(),
      });
      const zpJson = await zpRes.json();
      if (zpJson?.order_url) {
        return NextResponse.json({ success: true, orderId: appTransId, mode: 'remote_sandbox', paymentUrl: zpJson.order_url });
      }
    }

    const demoUrl = new URL(`${origin}/thanh-toan/cong-demo`);
    demoUrl.searchParams.set('provider', 'zalopay');
    demoUrl.searchParams.set('orderId', appTransId);
    demoUrl.searchParams.set('requestId', String(appTime));
    demoUrl.searchParams.set('amount', String(finalPrice));
    demoUrl.searchParams.set('orderInfo', `Thanh toan ${packageName} cho ${userEmail}`);
    demoUrl.searchParams.set('signature', mac);

    return NextResponse.json({
      success: true,
      orderId: appTransId,
      mode: 'local_sandbox_demo',
      paymentUrl: demoUrl.toString(),
    });
  } catch {
    return NextResponse.json({ success: false, message: 'Lỗi khởi tạo cổng ZaloPay.' }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const origin = new URL(request.url).origin;
    const cfg = getZalopayConfig(origin);

    const apptransid = String(body?.orderId || '');
    const amount = Number(body?.amount || 0);
    const status = Number(body?.status ?? 1); // 1 = success, -49 = user canceled, -68 = insufficient funds

    const rawChecksum = `${cfg.appId}|${apptransid}|${amount}|${status}`;
    const checksum = hmacSha256(cfg.key2, rawChecksum);

    const cbUrl = new URL(cfg.redirectUrl);
    cbUrl.searchParams.set('apptransid', apptransid);
    cbUrl.searchParams.set('amount', String(amount));
    cbUrl.searchParams.set('status', String(status));
    cbUrl.searchParams.set('checksum', checksum);

    return NextResponse.json({ success: true, callbackUrl: cbUrl.toString() });
  } catch {
    return NextResponse.json({ success: false, message: 'Lỗi ký callback ZaloPay.' }, { status: 400 });
  }
}
