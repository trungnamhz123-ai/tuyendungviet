import { NextResponse } from 'next/server';
import {
  getUserWallet,
  updateUserBankAccount,
  withdrawWalletToBank,
} from '@/lib/vip/walletStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  if (!email) {
    return NextResponse.json(
      { success: false, message: 'Thiếu email tài khoản.' },
      { status: 400 }
    );
  }
  const wallet = await getUserWallet(email);
  return NextResponse.json({ success: true, data: wallet });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Thiếu email tài khoản.' },
        { status: 400 }
      );
    }

    if (body?.action === 'withdraw') {
      const result = await withdrawWalletToBank({
        userEmail: email,
        amount: body?.amount !== undefined ? Number(body.amount) : undefined,
      });
      return NextResponse.json(
        {
          success: result.ok,
          message: result.message,
          data: result.wallet,
        },
        { status: result.ok ? 200 : 400 }
      );
    }

    const bankName = String(body?.bankName || '').trim();
    const accountNumber = String(body?.accountNumber || '').trim();
    const accountHolder = String(body?.accountHolder || '').trim();

    if (!bankName || !accountNumber || !accountHolder) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản.',
        },
        { status: 400 }
      );
    }

    const wallet = await updateUserBankAccount({
      userEmail: email,
      bankName,
      accountNumber,
      accountHolder,
    });

    return NextResponse.json({
      success: true,
      message: 'Đã liên kết tài khoản ngân hàng nhận tiền hoàn thành công.',
      data: wallet,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Không thể cập nhật thông tin ví tiền.' },
      { status: 500 }
    );
  }
}
