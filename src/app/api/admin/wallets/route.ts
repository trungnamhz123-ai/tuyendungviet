import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { requireAdmin } from '@/lib/auth/adminGuard';
import { appendAuditLog } from '@/lib/admin/auditLog';
import {
  creditWalletRefund,
  getUserWallet,
  withdrawWalletToBank,
} from '@/lib/vip/walletStore';
import { pushNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    await dbConnect();
    const users = (await UserModel.find({ role: { $in: ['Candidate', 'Recruiter'] } })
      .select('email role fullName companyName walletBalance bankAccount walletTransactions')
      .sort({ walletBalance: -1, updatedAt: -1 })
      .lean()) as Array<Record<string, any>>;

    const rows = users.map((u) => {
      const bank = u.bankAccount?.accountNumber
        ? {
            bankName: String(u.bankAccount.bankName || ''),
            accountNumber: String(u.bankAccount.accountNumber || ''),
            accountHolder: String(u.bankAccount.accountHolder || ''),
          }
        : null;

      const txs = (Array.isArray(u.walletTransactions) ? u.walletTransactions : []) as Array<
        Record<string, any>
      >;
      return {
        userId: String(u._id),
        email: String(u.email),
        role: String(u.role),
        displayName: String(u.companyName || u.fullName || u.email),
        walletBalance: Math.max(0, Number(u.walletBalance || 0)),
        bankAccount: bank,
        walletTransactions: txs.slice(0, 10).map((t) => ({
          id: String(t.id || ''),
          type: String(t.type || 'REFUND'),
          amount: Number(t.amount || 0),
          description: String(t.description || ''),
          status: String(t.status || 'COMPLETED'),
          bankInfo: t.bankInfo ? String(t.bankInfo) : '',
          createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
        })),
      };
    });

    const totalWalletBalance = rows.reduce((s: number, r) => s + r.walletBalance, 0);
    const usersWithBalanceCount = rows.filter((r) => r.walletBalance > 0).length;
    const bankLinkedCount = rows.filter((r) => Boolean(r.bankAccount?.accountNumber)).length;
    const totalRefunded = rows.reduce(
      (s: number, r) =>
        s +
        r.walletTransactions
          .filter((t) => t.type === 'REFUND' || t.type === 'ADJUST')
          .reduce((a: number, b) => a + b.amount, 0),
      0
    );

    return NextResponse.json({
      success: true,
      data: {
        wallets: rows,
        summary: {
          totalUsers: rows.length,
          totalWalletBalance,
          usersWithBalanceCount,
          bankLinkedCount,
          totalRefunded,
        },
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Không thể tải dữ liệu ví người dùng.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = requireAdmin(request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const action = String(body?.action || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Thiếu email tài khoản.' },
        { status: 400 }
      );
    }

    if (action === 'credit') {
      const amount = Math.round(Number(body?.amount || 0));
      const reason = String(body?.reason || '').trim() || 'Admin cộng tiền hoàn / điều chỉnh Ví';
      if (amount <= 0) {
        return NextResponse.json(
          { success: false, message: 'Số tiền cộng vào Ví phải lớn hơn 0.' },
          { status: 400 }
        );
      }

      const wallet = await creditWalletRefund({
        userEmail: email,
        amount,
        description: reason,
        referenceCode: `ADM-${Date.now().toString().slice(-6)}`,
      });

      appendAuditLog({
        module: 'Quản lý Ví tiền hoàn (Admin)',
        status: 'SUCCESS',
        summary: `Admin cộng ${amount.toLocaleString('vi-VN')}đ vào Ví của ${email}.`,
        reason,
        actor: 'ADMIN',
      });

      try {
        pushNotification({
          title: `💰 Ví của bạn vừa được cộng ${amount.toLocaleString('vi-VN')}đ`,
          message: `${reason}. Số dư hiện tại: ${wallet.walletBalance.toLocaleString('vi-VN')}đ.`,
          type: 'system',
          link: '/goi-vip/kiem-tra#wallet',
        });
      } catch {
        // Ignore
      }

      return NextResponse.json({
        success: true,
        message: `Đã cộng ${amount.toLocaleString('vi-VN')}đ vào Ví của ${email}.`,
        data: wallet,
      });
    }

    if (action === 'payout') {
      const result = await withdrawWalletToBank({ userEmail: email });
      if (result.ok) {
        appendAuditLog({
          module: 'Quản lý Ví tiền hoàn (Admin)',
          status: 'SUCCESS',
          summary: `Admin đối soát chi trả tiền hoàn từ Ví của ${email} về TK ngân hàng liên kết.`,
          reason: String(body?.reason || 'Admin xác nhận giải ngân tiền hoàn.'),
          actor: 'ADMIN',
        });
      }
      return NextResponse.json(
        {
          success: result.ok,
          message: result.message,
          data: result.wallet,
        },
        { status: result.ok ? 200 : 400 }
      );
    }

    const wallet = await getUserWallet(email);
    return NextResponse.json(
      { success: false, message: 'Hành động không hợp lệ.', data: wallet },
      { status: 400 }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi xử lý ví tiền.',
      },
      { status: 500 }
    );
  }
}
