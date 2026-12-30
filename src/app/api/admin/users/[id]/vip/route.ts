import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';
import {
  listVipTransactions,
  createVipTransaction,
  updateVipTransactionStatus,
  cancelActivePackagesForUser,
  getUserVipSummary,
} from '@/lib/vip/transactionsStore';
import { creditWalletRefund, getUserWallet } from '@/lib/vip/walletStore';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    await dbConnect();
    const { id } = context.params;
    const user = await UserModel.findById(id).lean();
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy tài khoản người dùng.' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const action = String(body?.action || '').trim();
    const userEmail = String(user.email);
    const userRole: 'Candidate' | 'Recruiter' =
      user.role === 'Recruiter' ? 'Recruiter' : 'Candidate';
    const reason = String(body?.reason || '').trim();

    if (action === 'activate') {
      const packageId = String(body?.packageId || '').trim();
      const packageName = String(body?.packageName || '').trim();
      const cycleLabel = String(body?.cycleLabel || '30 ngày').trim();
      const price = Math.max(0, Number(body?.price || 0));

      if (!packageId || !packageName) {
        return NextResponse.json(
          { success: false, message: 'Vui lòng chọn gói VIP cần kích hoạt.' },
          { status: 400 }
        );
      }

      const { transaction } = await createVipTransaction({
        userEmail,
        userName: user.fullName || userEmail.split('@')[0],
        role: userRole,
        packageId,
        packageName,
        cycleLabel,
        originalPrice: price,
        deductedFee: 0,
        finalPrice: price,
        paymentMethod: 'vietqr',
        note: reason || 'Admin đăng ký / kích hoạt gói VIP hỗ trợ do lỗi thanh toán.',
      });

      if (transaction.status !== 'COMPLETED') {
        await updateVipTransactionStatus({
          transactionCode: transaction.transactionCode,
          status: 'COMPLETED',
          processedBy: 'ADMIN_INTERVENTION',
          note: reason || 'Admin ép kích hoạt gói VIP hỗ trợ người dùng.',
        });
      }

      await cancelActivePackagesForUser(
        userEmail,
        userRole,
        `Đã thay thế khi Admin cấp gói mới "${packageName}".`,
        transaction.transactionCode
      );

      appendAuditLog({
        module: 'Quản lý Gói VIP (Admin Can Thiệp)',
        status: 'SUCCESS',
        summary: `Admin kích hoạt gói "${packageName}" cho ${userEmail} (${transaction.transactionCode}).`,
        reason: reason || 'Hỗ trợ người dùng/NTD gặp lỗi đăng ký gói VIP.',
        actor: 'ADMIN',
      });

      try {
        pushNotification({
          title: '👑 Admin đã kích hoạt gói VIP cho bạn',
          message: `Gói "${packageName}" (${cycleLabel}) đã được Quản trị viên kích hoạt cho tài khoản ${userEmail}.`,
          type: 'system',
          link: '/goi-vip/kiem-tra',
        });
      } catch {
        // Ignore notification error
      }

      const [{ transactions }, wallet] = await Promise.all([
        listVipTransactions(),
        getUserWallet(userEmail),
      ]);
      const vipSummary = getUserVipSummary(userEmail, transactions);

      return NextResponse.json({
        success: true,
        message: `Đã kích hoạt gói "${packageName}" cho ${userEmail}.`,
        data: {
          vipSummary: {
            hasActiveVip: vipSummary.hasActiveVip,
            activeVip: vipSummary.activeVip,
            recentTransactions: vipSummary.userTransactions.slice(0, 5),
          },
          wallet,
        },
      });
    }

    if (action === 'cancel') {
      const { transactions } = await listVipTransactions();
      const currentSummary = getUserVipSummary(userEmail, transactions);
      const targetCode =
        String(body?.transactionCode || '').trim() ||
        currentSummary.activeVip?.transactionCode ||
        '';

      if (!targetCode) {
        return NextResponse.json(
          { success: false, message: 'Tài khoản này không có gói VIP đang hoạt động để hủy.' },
          { status: 400 }
        );
      }

      const refundToWallet = Boolean(body?.refundToWallet);
      const defaultRefund = currentSummary.activeVip?.finalPrice || 0;
      const refundAmount = refundToWallet
        ? Math.max(0, Math.round(Number(body?.refundAmount ?? defaultRefund)))
        : 0;

      const cancelNote = refundToWallet && refundAmount > 0
        ? `Admin hủy gói & hoàn ${refundAmount.toLocaleString('vi-VN')}đ vào Ví (${reason || 'Hỗ trợ sự cố'})`
        : `Admin hủy gói VIP (${reason || 'Can thiệp quản trị'})`;

      await updateVipTransactionStatus({
        transactionCode: targetCode,
        status: 'CANCELLED',
        processedBy: 'ADMIN_INTERVENTION',
        note: cancelNote,
      });

      let wallet = await getUserWallet(userEmail);
      if (refundToWallet && refundAmount > 0) {
        wallet = await creditWalletRefund({
          userEmail,
          amount: refundAmount,
          description: `Hoàn tiền hủy gói ${currentSummary.activeVip?.packageName || targetCode} từ Admin`,
          referenceCode: targetCode,
        });
      }

      appendAuditLog({
        module: 'Quản lý Gói VIP (Admin Can Thiệp)',
        status: 'SUCCESS',
        summary: `Admin hủy gói ${targetCode} của ${userEmail}${refundToWallet && refundAmount > 0 ? ` và hoàn ${refundAmount.toLocaleString('vi-VN')}đ vào Ví` : ''}.`,
        reason: reason || 'Admin hủy gói VIP hỗ trợ sự cố.',
        actor: 'ADMIN',
      });

      try {
        pushNotification({
          title:
            refundToWallet && refundAmount > 0
              ? `💰 Hoàn ${refundAmount.toLocaleString('vi-VN')}đ vào Ví tiền hoàn`
              : 'Gói VIP đã được Admin hủy theo yêu cầu',
          message:
            refundToWallet && refundAmount > 0
              ? `Admin đã hủy gói ${targetCode} và hoàn ${refundAmount.toLocaleString('vi-VN')}đ vào Ví của bạn. ${wallet.bankAccount?.accountNumber ? 'Bạn có thể rút về tài khoản ngân hàng đã liên kết.' : 'Vui lòng liên kết tài khoản ngân hàng tại mục Quản lý Gói VIP để rút tiền.'}`
              : `Gói ${targetCode} của tài khoản ${userEmail} đã được Quản trị viên hủy.`,
          type: 'system',
          link: '/goi-vip/kiem-tra',
        });
      } catch {
        // Ignore notification error
      }

      const { transactions: nextTxs } = await listVipTransactions();
      const nextSummary = getUserVipSummary(userEmail, nextTxs);

      return NextResponse.json({
        success: true,
        message:
          refundToWallet && refundAmount > 0
            ? `Đã hủy gói ${targetCode} và hoàn ${refundAmount.toLocaleString('vi-VN')}đ vào Ví của ${userEmail}.`
            : `Đã hủy gói ${targetCode} của ${userEmail}.`,
        data: {
          vipSummary: {
            hasActiveVip: nextSummary.hasActiveVip,
            activeVip: nextSummary.activeVip,
            recentTransactions: nextSummary.userTransactions.slice(0, 5),
          },
          wallet,
        },
      });
    }

    return NextResponse.json(
      { success: false, message: 'Hành động không hợp lệ (chỉ hỗ trợ activate hoặc cancel).' },
      { status: 400 }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi xử lý can thiệp gói VIP.',
      },
      { status: 500 }
    );
  }
}
