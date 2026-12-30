import { NextResponse } from 'next/server';
import {
  listVipTransactions,
  createVipTransaction,
  updateVipTransactionStatus,
  computeVipStats,
  cancelActivePackagesForUser,
} from '@/lib/vip/transactionsStore';
import { VipPaymentMethod, VipTransactionStatus } from '@/lib/db/models/VipTransaction';
import { pushNotification } from '@/lib/notifications/store';
import { isPackagePaymentOpen, isPaymentMethodOpen } from '@/lib/recruiter/packages';
import { sendVatInvoiceEmail } from '@/lib/email/mailer';

export const dynamic = 'force-dynamic';

function isAdminRequest(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie') || '';
  return /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookieHeader);
}

function getCycleDurationDays(cycleLabel: string, packageId: string): number {
  const lower = (cycleLabel || '').toLowerCase();
  if (lower.includes('năm') || packageId.includes('YEAR')) return 365;
  if (lower.includes('7')) return 7;
  return 30;
}

function buildActiveVipSummary(t: {
  transactionCode: string;
  packageId: string;
  packageName: string;
  cycleLabel: string;
  paymentMethod: string;
  finalPrice: number;
  createdAt: string;
}) {
  const days = getCycleDurationDays(t.cycleLabel, t.packageId);
  const startMs = new Date(t.createdAt).getTime();
  const expMs = startMs + days * 24 * 60 * 60 * 1000;
  const remainingDays = Math.max(0, Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000)));
  return {
    transactionCode: t.transactionCode,
    packageId: t.packageId,
    packageName: t.packageName,
    cycleLabel: t.cycleLabel,
    paymentMethod: t.paymentMethod,
    finalPrice: t.finalPrice,
    activatedAt: t.createdAt,
    expiresAt: new Date(expMs).toISOString(),
    remainingDays,
    isActive: remainingDays > 0,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  const { transactions, dbConnected } = await listVipTransactions();

  if (email) {
    const userTransactions = transactions.filter(
      (t) => t.userEmail.toLowerCase() === email
    );
    const activePackages = userTransactions
      .filter((t) => t.status === 'COMPLETED')
      .map(buildActiveVipSummary)
      .filter((pkg) => pkg.isActive);
    const activeVip = activePackages[0] || null;

    return NextResponse.json({
      success: true,
      dbConnected,
      data: {
        hasActiveVip: activePackages.length > 0,
        activeVip,
        activePackages,
        userTransactions,
      },
    });
  }

  const stats = computeVipStats(transactions);
  return NextResponse.json({
    success: true,
    dbConnected,
    data: {
      transactions,
      stats,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userEmail = String(body?.userEmail || '').trim();
    const packageId = String(body?.packageId || '').trim();
    const packageName = String(body?.packageName || '').trim();

    if (!userEmail || !packageId || !packageName) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng đăng nhập và chọn gói hợp lệ trước khi thanh toán.' },
        { status: 400 }
      );
    }

    const paymentMethod: VipPaymentMethod =
      body?.paymentMethod === 'vnpay' || body?.paymentMethod === 'atm' || body?.paymentMethod === 'card'
        ? body.paymentMethod
        : 'vietqr';

    if (!isPackagePaymentOpen(packageId)) {
      return NextResponse.json(
        { success: false, message: 'Gói dịch vụ này hiện đang tạm đóng thanh toán bởi Quản trị viên.' },
        { status: 403 }
      );
    }

    if (!isPaymentMethodOpen(paymentMethod)) {
      return NextResponse.json(
        { success: false, message: 'Phương thức thanh toán này hiện đang tạm đóng bảo trì bởi Quản trị viên.' },
        { status: 403 }
      );
    }

    const { transaction, dbConnected } = await createVipTransaction({
      userEmail,
      userName: typeof body?.userName === 'string' ? body.userName : userEmail.split('@')[0],
      role: body?.role === 'Candidate' ? 'Candidate' : 'Recruiter',
      packageId,
      packageName,
      cycleLabel: String(body?.cycleLabel || '30 ngày'),
      originalPrice: Number(body?.originalPrice || 0),
      deductedFee: Number(body?.deductedFee || 0),
      finalPrice: Number(body?.finalPrice || 0),
      paymentMethod,
      simulateFailure: Boolean(body?.simulateFailure),
      note: typeof body?.note === 'string' ? body.note : '',
    });

    if (transaction.status === 'COMPLETED') {
      await cancelActivePackagesForUser(
        userEmail,
        transaction.role,
        `Đã tự động hủy để chuyển sang gói mới "${transaction.packageName}" (không hoàn tiền gói cũ).`,
        transaction.transactionCode
      );
    }

    if (transaction.status === 'FAILED' || transaction.status === 'REJECTED') {
      pushNotification({
        title: `🚨 [Rủi ro ${transaction.riskScore}/100] Giao dịch nạp VIP lỗi (${transaction.transactionCode})`,
        message: `${transaction.userEmail} · ${transaction.packageName} (${transaction.finalPrice.toLocaleString('vi-VN')}đ) thất bại: ${transaction.failureReason || transaction.riskReasons.join(', ')}`,
        type: 'system',
        link: '/admin-vip-stats',
      });
    } else if (transaction.riskLevel === 'HIGH') {
      pushNotification({
        title: `⚠️ Cảnh báo rủi ro cao (${transaction.riskScore}/100) — ${transaction.transactionCode}`,
        message: `${transaction.userEmail} nạp ${transaction.finalPrice.toLocaleString('vi-VN')}đ: ${transaction.riskReasons.join('; ')}`,
        type: 'system',
        link: '/admin-vip-stats',
      });
    }

    let vatEmailSent = false;
    const vatInfo = body?.vatInfo && typeof body.vatInfo === 'object' ? body.vatInfo : null;
    if (transaction.status === 'COMPLETED' && vatInfo?.needVat) {
      const targetVatEmail = String(vatInfo.email || userEmail).trim();
      if (targetVatEmail) {
        try {
          await sendVatInvoiceEmail({
            toEmail: targetVatEmail,
            entityName: String(vatInfo.entityName || transaction.userName || userEmail),
            taxCode: String(vatInfo.taxCode || 'N/A'),
            transactionCode: transaction.transactionCode,
            packageName: transaction.packageName,
            cycleLabel: transaction.cycleLabel,
            paymentMethod: transaction.paymentMethod,
            originalPrice: transaction.originalPrice,
            deductedFee: transaction.deductedFee,
            finalPrice: transaction.finalPrice,
            issuedAt: transaction.createdAt,
          });
          vatEmailSent = true;
        } catch (mailErr) {
          console.warn('[VIP] Send VAT invoice email failed:', mailErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      dbConnected,
      vatEmailSent,
      data: transaction,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Không thể tạo giao dịch nạp VIP.' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    // Send VAT electronic invoice email for a completed transaction
    if (body?.action === 'send_vat_invoice') {
      const transactionCode = String(body?.transactionCode || '').trim();
      const userEmail = String(body?.userEmail || '').trim().toLowerCase();
      const vatEmail = String(body?.vatEmail || userEmail).trim();
      const entityName = String(body?.entityName || '').trim();
      const taxCode = String(body?.taxCode || '').trim();

      if (!transactionCode || !userEmail || !vatEmail) {
        return NextResponse.json(
          { success: false, message: 'Thiếu mã giao dịch hoặc email nhận hóa đơn VAT.' },
          { status: 400 }
        );
      }

      const { transactions } = await listVipTransactions();
      const target = transactions.find(
        (t) => t.transactionCode === transactionCode && t.userEmail.toLowerCase() === userEmail
      );

      if (!target) {
        return NextResponse.json(
          { success: false, message: 'Không tìm thấy giao dịch của tài khoản này.' },
          { status: 404 }
        );
      }

      if (target.status !== 'COMPLETED') {
        return NextResponse.json(
          { success: false, message: 'Chỉ xuất hóa đơn VAT cho giao dịch đã thanh toán thành công.' },
          { status: 400 }
        );
      }

      await sendVatInvoiceEmail({
        toEmail: vatEmail,
        entityName: entityName || target.userName || userEmail,
        taxCode: taxCode || 'Chưa cập nhật',
        transactionCode: target.transactionCode,
        packageName: target.packageName,
        cycleLabel: target.cycleLabel,
        paymentMethod: target.paymentMethod,
        originalPrice: target.originalPrice,
        deductedFee: target.deductedFee,
        finalPrice: target.finalPrice,
        issuedAt: target.createdAt,
      });

      pushNotification({
        title: `Đã gửi hóa đơn VAT (${target.transactionCode})`,
        message: `Hóa đơn điện tử đã được gửi tới ${vatEmail}.`,
        type: 'system',
        link: '/goi-vip/kiem-tra',
      });

      return NextResponse.json({
        success: true,
        message: `Đã xuất và gửi hóa đơn VAT điện tử tới ${vatEmail}.`,
        sentTo: vatEmail,
      });
    }

    // User self-cancellation of their own active VIP package
    if (body?.action === 'cancel') {
      const transactionCode = String(body?.transactionCode || '').trim();
      const userEmail = String(body?.userEmail || '').trim().toLowerCase();

      if (!transactionCode || !userEmail) {
        return NextResponse.json(
          { success: false, message: 'Thiếu mã giao dịch hoặc email tài khoản để hủy gói.' },
          { status: 400 }
        );
      }

      const { transactions } = await listVipTransactions();
      const target = transactions.find(
        (t) => t.transactionCode === transactionCode && t.userEmail.toLowerCase() === userEmail
      );

      if (!target) {
        return NextResponse.json(
          { success: false, message: 'Không tìm thấy gói VIP thuộc tài khoản này.' },
          { status: 404 }
        );
      }

      if (target.status !== 'COMPLETED') {
        return NextResponse.json(
          { success: false, message: 'Chỉ có thể hủy gói VIP đang hoạt động.' },
          { status: 400 }
        );
      }

      const updated = await updateVipTransactionStatus({
        transactionCode,
        status: 'CANCELLED',
        note: typeof body?.note === 'string' && body.note.trim() ? body.note.trim() : 'Người dùng tự hủy gói VIP',
        processedBy: 'USER_CANCELLED',
      });

      if (!updated) {
        return NextResponse.json(
          { success: false, message: 'Không thể cập nhật trạng thái hủy gói.' },
          { status: 500 }
        );
      }

      pushNotification({
        title: `Đã hủy gói VIP (${updated.transactionCode})`,
        message: `${updated.userEmail} đã hủy gói ${updated.packageName}.`,
        type: 'system',
        link: '/goi-vip/kiem-tra',
      });

      const refreshed = await listVipTransactions();
      const userTransactions = refreshed.transactions.filter(
        (t) => t.userEmail.toLowerCase() === userEmail
      );
      const activePackages = userTransactions
        .filter((t) => t.status === 'COMPLETED')
        .map(buildActiveVipSummary)
        .filter((pkg) => pkg.isActive);

      return NextResponse.json({
        success: true,
        data: {
          updated,
          hasActiveVip: activePackages.length > 0,
          activeVip: activePackages[0] || null,
          activePackages,
          userTransactions,
        },
      });
    }

    if (!isAdminRequest(request)) {
      return NextResponse.json(
        { success: false, message: 'Chỉ Quản trị viên mới có quyền duyệt giao dịch nạp VIP.' },
        { status: 403 }
      );
    }

    const transactionCode = String(body?.transactionCode || '').trim();
    const status = body?.status as VipTransactionStatus;

    if (!transactionCode || !['COMPLETED', 'FAILED', 'REJECTED', 'PENDING', 'CANCELLED'].includes(status)) {
      return NextResponse.json(
        { success: false, message: 'Mã giao dịch hoặc trạng thái không hợp lệ.' },
        { status: 400 }
      );
    }

    const updated = await updateVipTransactionStatus({
      transactionCode,
      status,
      note: typeof body?.note === 'string' ? body.note : undefined,
      processedBy: 'ADMIN',
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy giao dịch cần cập nhật.' },
        { status: 404 }
      );
    }

    pushNotification({
      title:
        status === 'COMPLETED'
          ? `Gói VIP đã được kích hoạt (${updated.transactionCode})`
          : `Yêu cầu nạp VIP bị từ chối (${updated.transactionCode})`,
      message: `${updated.userEmail} · ${updated.packageName} — ${updated.finalPrice.toLocaleString('vi-VN')} VNĐ`,
      type: 'system',
      link: '/admin-vip-stats',
    });

    const { transactions } = await listVipTransactions();
    return NextResponse.json({
      success: true,
      data: updated,
      stats: computeVipStats(transactions),
      transactions,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Lỗi cập nhật giao dịch.' },
      { status: 400 }
    );
  }
}
