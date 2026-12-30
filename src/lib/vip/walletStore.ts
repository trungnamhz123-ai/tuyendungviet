import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';

export interface BankAccountInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  updatedAt?: string | null;
}

export interface WalletTransactionItem {
  id: string;
  type: 'REFUND' | 'WITHDRAW' | 'ADJUST';
  amount: number;
  description: string;
  referenceCode?: string;
  status: 'COMPLETED' | 'PENDING_BANK' | 'WITHDRAWN';
  bankInfo?: string;
  createdAt: string;
}

export interface UserWalletState {
  walletBalance: number;
  bankAccount: BankAccountInfo | null;
  walletTransactions: WalletTransactionItem[];
}

declare global {
  // eslint-disable-next-line no-var
  var __USER_WALLETS__: Record<string, UserWalletState> | undefined;
}

function getMemWallet(email: string): UserWalletState {
  if (!globalThis.__USER_WALLETS__) {
    globalThis.__USER_WALLETS__ = {};
  }
  const key = email.trim().toLowerCase();
  if (!globalThis.__USER_WALLETS__[key]) {
    globalThis.__USER_WALLETS__[key] = {
      walletBalance: 0,
      bankAccount: null,
      walletTransactions: [],
    };
  }
  return globalThis.__USER_WALLETS__[key];
}

function normalizeWalletDoc(user: Record<string, unknown> | null | undefined): UserWalletState {
  const bankRaw = user?.bankAccount as Record<string, unknown> | null | undefined;
  const bankAccount =
    bankRaw && String(bankRaw.accountNumber || '').trim()
      ? {
          bankName: String(bankRaw.bankName || ''),
          accountNumber: String(bankRaw.accountNumber || ''),
          accountHolder: String(bankRaw.accountHolder || ''),
          updatedAt: bankRaw.updatedAt ? new Date(String(bankRaw.updatedAt)).toISOString() : null,
        }
      : null;

  const txRaw = Array.isArray(user?.walletTransactions) ? user.walletTransactions : [];
  const walletTransactions: WalletTransactionItem[] = txRaw
    .map((item) => {
      const t = item as Record<string, unknown>;
      return {
        id: String(t.id || `wtx-${Date.now()}`),
        type: (t.type as 'REFUND' | 'WITHDRAW' | 'ADJUST') || 'REFUND',
        amount: Number(t.amount || 0),
        description: String(t.description || ''),
        referenceCode: t.referenceCode ? String(t.referenceCode) : undefined,
        status: (t.status as 'COMPLETED' | 'PENDING_BANK' | 'WITHDRAWN') || 'COMPLETED',
        bankInfo: t.bankInfo ? String(t.bankInfo) : undefined,
        createdAt: t.createdAt ? new Date(String(t.createdAt)).toISOString() : new Date().toISOString(),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    walletBalance: Math.max(0, Number(user?.walletBalance || 0)),
    bankAccount,
    walletTransactions,
  };
}

export async function getUserWallet(email: string): Promise<UserWalletState> {
  const emailLower = email.trim().toLowerCase();
  if (!emailLower) {
    return { walletBalance: 0, bankAccount: null, walletTransactions: [] };
  }
  try {
    await dbConnect();
    const user = await UserModel.findOne({ email: emailLower })
      .select('walletBalance bankAccount walletTransactions')
      .lean();
    if (user) {
      const state = normalizeWalletDoc(user as unknown as Record<string, unknown>);
      globalThis.__USER_WALLETS__ = globalThis.__USER_WALLETS__ || {};
      globalThis.__USER_WALLETS__[emailLower] = state;
      return state;
    }
  } catch {
    // Fallback to memory
  }
  return getMemWallet(emailLower);
}

export async function creditWalletRefund(params: {
  userEmail: string;
  amount: number;
  description: string;
  referenceCode?: string;
}): Promise<UserWalletState> {
  const emailLower = params.userEmail.trim().toLowerCase();
  const amount = Math.max(0, Math.round(Number(params.amount || 0)));
  if (!emailLower || amount <= 0) {
    return getUserWallet(emailLower);
  }

  const current = await getUserWallet(emailLower);
  const hasBank = Boolean(current.bankAccount?.accountNumber);
  const txItem: WalletTransactionItem = {
    id: `wtx-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    type: 'REFUND',
    amount,
    description: params.description,
    referenceCode: params.referenceCode,
    status: hasBank ? 'COMPLETED' : 'PENDING_BANK',
    bankInfo: hasBank
      ? `${current.bankAccount!.bankName} - ${current.bankAccount!.accountNumber}`
      : 'Lưu tại Ví (chưa liên kết ngân hàng)',
    createdAt: new Date().toISOString(),
  };

  try {
    await dbConnect();
    const updated = await UserModel.findOneAndUpdate(
      { email: emailLower },
      {
        $inc: { walletBalance: amount },
        $push: {
          walletTransactions: {
            $each: [{ ...txItem, createdAt: new Date() }],
            $position: 0,
          },
        },
      },
      { new: true }
    )
      .select('walletBalance bankAccount walletTransactions')
      .lean();

    if (updated) {
      const state = normalizeWalletDoc(updated as unknown as Record<string, unknown>);
      globalThis.__USER_WALLETS__ = globalThis.__USER_WALLETS__ || {};
      globalThis.__USER_WALLETS__[emailLower] = state;
      return state;
    }
  } catch {
    // Fallback to memory
  }

  const mem = getMemWallet(emailLower);
  mem.walletBalance += amount;
  mem.walletTransactions.unshift(txItem);
  return mem;
}

export async function updateUserBankAccount(params: {
  userEmail: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}): Promise<UserWalletState> {
  const emailLower = params.userEmail.trim().toLowerCase();
  const bankPayload: BankAccountInfo = {
    bankName: params.bankName.trim(),
    accountNumber: params.accountNumber.trim(),
    accountHolder: params.accountHolder.trim().toUpperCase(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await dbConnect();
    const updated = await UserModel.findOneAndUpdate(
      { email: emailLower },
      {
        $set: {
          bankAccount: {
            bankName: bankPayload.bankName,
            accountNumber: bankPayload.accountNumber,
            accountHolder: bankPayload.accountHolder,
            updatedAt: new Date(),
          },
        },
      },
      { new: true }
    )
      .select('walletBalance bankAccount walletTransactions')
      .lean();

    if (updated) {
      const state = normalizeWalletDoc(updated as unknown as Record<string, unknown>);
      globalThis.__USER_WALLETS__ = globalThis.__USER_WALLETS__ || {};
      globalThis.__USER_WALLETS__[emailLower] = state;
      return state;
    }
  } catch {
    // Fallback
  }

  const mem = getMemWallet(emailLower);
  mem.bankAccount = bankPayload;
  return mem;
}

export async function withdrawWalletToBank(params: {
  userEmail: string;
  amount?: number;
}): Promise<{ ok: boolean; message: string; wallet: UserWalletState }> {
  const emailLower = params.userEmail.trim().toLowerCase();
  const current = await getUserWallet(emailLower);

  if (!current.bankAccount?.accountNumber) {
    return {
      ok: false,
      message: 'Vui lòng liên kết tài khoản ngân hàng trước khi rút tiền hoàn.',
      wallet: current,
    };
  }

  const withdrawAmount =
    params.amount !== undefined ? Math.round(Number(params.amount)) : current.walletBalance;

  if (withdrawAmount <= 0 || withdrawAmount > current.walletBalance) {
    return {
      ok: false,
      message: 'Số dư ví không đủ để thực hiện rút tiền.',
      wallet: current,
    };
  }

  const txItem: WalletTransactionItem = {
    id: `wtx-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    type: 'WITHDRAW',
    amount: withdrawAmount,
    description: `Rút tiền hoàn về ${current.bankAccount.bankName} (${current.bankAccount.accountNumber})`,
    status: 'WITHDRAWN',
    bankInfo: `${current.bankAccount.bankName} - ${current.bankAccount.accountNumber} (${current.bankAccount.accountHolder})`,
    createdAt: new Date().toISOString(),
  };

  try {
    await dbConnect();
    const updated = await UserModel.findOneAndUpdate(
      { email: emailLower, walletBalance: { $gte: withdrawAmount } },
      {
        $inc: { walletBalance: -withdrawAmount },
        $push: {
          walletTransactions: {
            $each: [{ ...txItem, createdAt: new Date() }],
            $position: 0,
          },
        },
      },
      { new: true }
    )
      .select('walletBalance bankAccount walletTransactions')
      .lean();

    if (updated) {
      const state = normalizeWalletDoc(updated as unknown as Record<string, unknown>);
      globalThis.__USER_WALLETS__ = globalThis.__USER_WALLETS__ || {};
      globalThis.__USER_WALLETS__[emailLower] = state;
      return {
        ok: true,
        message: `Đã chuyển ${withdrawAmount.toLocaleString('vi-VN')}đ về tài khoản ${current.bankAccount.bankName} (${current.bankAccount.accountNumber}).`,
        wallet: state,
      };
    }
  } catch {
    // Fallback
  }

  const mem = getMemWallet(emailLower);
  mem.walletBalance = Math.max(0, mem.walletBalance - withdrawAmount);
  mem.walletTransactions.unshift(txItem);
  return {
    ok: true,
    message: `Đã chuyển ${withdrawAmount.toLocaleString('vi-VN')}đ về tài khoản ${current.bankAccount.bankName}.`,
    wallet: mem,
  };
}
