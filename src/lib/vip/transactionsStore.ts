import { dbConnect } from '@/lib/db/mongodb';
import {
  VipTransactionModel,
  VipPaymentMethod,
  VipTransactionStatus,
  VipRiskLevel,
} from '@/lib/db/models/VipTransaction';

export interface VipTransactionRecord {
  id: string;
  transactionCode: string;
  userEmail: string;
  userName: string;
  role: 'Recruiter' | 'Candidate';
  packageId: string;
  packageName: string;
  cycleLabel: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  paymentMethod: VipPaymentMethod;
  status: VipTransactionStatus;
  riskScore: number;
  riskLevel: VipRiskLevel;
  riskReasons: string[];
  failureReason?: string;
  note?: string;
  processedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VipStatsSummary {
  totalTransactions: number;
  completedCount: number;
  failedCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  totalRevenueCompleted: number;
  failedAmount: number;
  totalTrialDeducted: number;
  recruiterCount: number;
  candidateCount: number;
  revenueByPackage: Array<{
    packageId: string;
    packageName: string;
    count: number;
    completedCount: number;
    revenue: number;
  }>;
  revenueByMethod: Array<{
    method: VipPaymentMethod;
    label: string;
    count: number;
    revenue: number;
  }>;
}

declare global {
  // eslint-disable-next-line no-var
  var __VIP_TRANSACTIONS__: VipTransactionRecord[] | undefined;
}

if (!globalThis.__VIP_TRANSACTIONS__) {
  globalThis.__VIP_TRANSACTIONS__ = [];
}

function normalizeDoc(doc: Record<string, unknown>): VipTransactionRecord {
  return {
    id: String(doc._id || doc.id || doc.transactionCode),
    transactionCode: String(doc.transactionCode || ''),
    userEmail: String(doc.userEmail || ''),
    userName: String(doc.userName || ''),
    role: doc.role === 'Candidate' ? 'Candidate' : 'Recruiter',
    packageId: String(doc.packageId || ''),
    packageName: String(doc.packageName || ''),
    cycleLabel: String(doc.cycleLabel || '30 ngày'),
    originalPrice: Number(doc.originalPrice || 0),
    deductedFee: Number(doc.deductedFee || 0),
    finalPrice: Number(doc.finalPrice || 0),
    paymentMethod: (doc.paymentMethod as VipPaymentMethod) || 'vietqr',
    status: (doc.status as VipTransactionStatus) || 'COMPLETED',
    riskScore: Number(doc.riskScore ?? 10),
    riskLevel: (doc.riskLevel as VipRiskLevel) || 'LOW',
    riskReasons: Array.isArray(doc.riskReasons) ? doc.riskReasons.map(String) : [],
    failureReason: doc.failureReason ? String(doc.failureReason) : '',
    note: doc.note ? String(doc.note) : '',
    processedBy: doc.processedBy ? String(doc.processedBy) : 'AUTO_PAYMENT_ENGINE',
    createdAt: doc.createdAt ? new Date(doc.createdAt as string | Date).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string | Date).toISOString() : new Date().toISOString(),
  };
}

export async function listVipTransactions(): Promise<{
  transactions: VipTransactionRecord[];
  dbConnected: boolean;
}> {
  try {
    await dbConnect();
    const docs = await VipTransactionModel.find({}).sort({ createdAt: -1 }).lean();
    return {
      transactions: docs.map((d: unknown) => normalizeDoc(d as Record<string, unknown>)),
      dbConnected: true,
    };
  } catch {
    return {
      transactions: [...(globalThis.__VIP_TRANSACTIONS__ || [])].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
      dbConnected: false,
    };
  }
}

export function evaluateTransactionRisk(
  input: {
    userEmail: string;
    originalPrice: number;
    deductedFee: number;
    finalPrice: number;
    paymentMethod: VipPaymentMethod;
    simulateFailure?: boolean;
  },
  existingTransactions: VipTransactionRecord[]
): {
  riskScore: number;
  riskLevel: VipRiskLevel;
  riskReasons: string[];
  status: VipTransactionStatus;
  failureReason: string;
} {
  let score = 10;
  const reasons: string[] = [];

  if (input.finalPrice >= 5_000_000) {
    score += 20;
    reasons.push('Giao dịch giá trị cao (>= 5.000.000đ)');
  }
  if (input.paymentMethod === 'card' && input.finalPrice >= 1_500_000) {
    score += 15;
    reasons.push('Thanh toán thẻ quốc tế giá trị lớn');
  }
  if (input.deductedFee > input.originalPrice || (input.originalPrice > 0 && input.finalPrice <= 0)) {
    score += 40;
    reasons.push('Chênh lệch khấu trừ bất thường');
  }

  const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
  const recentUserTxs = existingTransactions.filter(
    (t) => t.userEmail.toLowerCase() === input.userEmail.toLowerCase()
  );
  const rapidCount = recentUserTxs.filter(
    (t) => new Date(t.createdAt).getTime() >= tenMinutesAgo
  ).length;
  if (rapidCount >= 2) {
    score += 35;
    reasons.push(`Nạp liên tiếp ${rapidCount + 1} lần trong 10 phút`);
  }

  const priorFailures = recentUserTxs.filter(
    (t) => t.status === 'FAILED' || t.status === 'REJECTED'
  ).length;
  if (priorFailures >= 1) {
    score += 30;
    reasons.push(`Tài khoản từng có ${priorFailures} giao dịch lỗi/thất bại`);
  }

  let status: VipTransactionStatus = 'COMPLETED';
  let failureReason = '';

  if (input.simulateFailure) {
    score = Math.max(score + 45, 85);
    status = 'FAILED';
    failureReason = 'Lỗi cổng thanh toán / Xác thực ngân hàng thất bại (Timeout hoặc từ chối 3DS).';
    reasons.push('Cổng thanh toán báo lỗi xử lý giao dịch');
  }

  const boundedScore = Math.min(100, score);
  const riskLevel: VipRiskLevel =
    boundedScore >= 70 ? 'HIGH' : boundedScore >= 40 ? 'MEDIUM' : 'LOW';

  if (reasons.length === 0) {
    reasons.push('Giao dịch hợp lệ, đối soát tự động an toàn');
  }

  return {
    riskScore: boundedScore,
    riskLevel,
    riskReasons: reasons,
    status,
    failureReason,
  };
}

export async function createVipTransaction(input: {
  userEmail: string;
  userName?: string;
  role: 'Recruiter' | 'Candidate';
  packageId: string;
  packageName: string;
  cycleLabel: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  paymentMethod: VipPaymentMethod;
  simulateFailure?: boolean;
  note?: string;
}): Promise<{ transaction: VipTransactionRecord; dbConnected: boolean }> {
  const transactionCode = `VIP-${Date.now().toString().slice(-6)}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;

  const { transactions: existing } = await listVipTransactions();
  const risk = evaluateTransactionRisk(
    {
      userEmail: input.userEmail,
      originalPrice: Math.max(0, Number(input.originalPrice)),
      deductedFee: Math.max(0, Number(input.deductedFee)),
      finalPrice: Math.max(0, Number(input.finalPrice)),
      paymentMethod: input.paymentMethod,
      simulateFailure: Boolean(input.simulateFailure),
    },
    existing
  );

  const payload = {
    transactionCode,
    userEmail: input.userEmail,
    userName: input.userName || input.userEmail.split('@')[0],
    role: input.role,
    packageId: input.packageId,
    packageName: input.packageName,
    cycleLabel: input.cycleLabel,
    originalPrice: Math.max(0, Number(input.originalPrice)),
    deductedFee: Math.max(0, Number(input.deductedFee)),
    finalPrice: Math.max(0, Number(input.finalPrice)),
    paymentMethod: input.paymentMethod,
    status: risk.status,
    riskScore: risk.riskScore,
    riskLevel: risk.riskLevel,
    riskReasons: risk.riskReasons,
    failureReason: risk.failureReason,
    note: input.note || (risk.status === 'COMPLETED' ? 'Kích hoạt VIP tự động thành công' : risk.failureReason),
    processedBy: 'AUTO_PAYMENT_ENGINE',
  };

  try {
    await dbConnect();
    const created = await VipTransactionModel.create(payload);
    return {
      transaction: normalizeDoc(created.toObject() as unknown as Record<string, unknown>),
      dbConnected: true,
    };
  } catch {
    const now = new Date().toISOString();
    const record: VipTransactionRecord = {
      id: transactionCode,
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    globalThis.__VIP_TRANSACTIONS__!.unshift(record);
    return { transaction: record, dbConnected: false };
  }
}

export interface ActiveVipSummary {
  transactionCode: string;
  packageId: string;
  packageName: string;
  cycleLabel: string;
  paymentMethod: string;
  finalPrice: number;
  activatedAt: string;
  expiresAt: string;
  remainingDays: number;
  isActive: boolean;
}

export function getCycleDurationDays(cycleLabel: string, packageId: string): number {
  const lower = (cycleLabel || '').toLowerCase();
  if (lower.includes('năm') || packageId.includes('YEAR')) return 365;
  if (lower.includes('7')) return 7;
  return 30;
}

export function buildActiveVipSummary(t: {
  transactionCode: string;
  packageId: string;
  packageName: string;
  cycleLabel: string;
  paymentMethod: string;
  finalPrice: number;
  createdAt: string;
}): ActiveVipSummary {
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

export function getUserVipSummary(email: string, allTransactions: VipTransactionRecord[]) {
  const emailLower = (email || '').trim().toLowerCase();
  const userTransactions = allTransactions.filter(
    (t) => t.userEmail.toLowerCase() === emailLower
  );
  const activePackages = userTransactions
    .filter((t) => t.status === 'COMPLETED')
    .map(buildActiveVipSummary)
    .filter((pkg) => pkg.isActive);
  const activeVip = activePackages[0] || null;
  const latestTransaction = userTransactions[0] || null;

  return {
    hasActiveVip: activePackages.length > 0,
    activeVip,
    activePackages,
    latestTransaction,
    userTransactions,
  };
}

export async function cancelActivePackagesForUser(
  userEmail: string,
  role: 'Recruiter' | 'Candidate',
  reason = 'Đã tự động hủy gói cũ khi đăng ký gói mới (không hoàn tiền)',
  excludeTransactionCode?: string
): Promise<void> {
  const emailLower = userEmail.trim().toLowerCase();
  if (!emailLower) return;
  try {
    await dbConnect();
    await VipTransactionModel.updateMany(
      {
        userEmail: { $regex: new RegExp(`^${emailLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        role,
        status: 'COMPLETED',
        ...(excludeTransactionCode ? { transactionCode: { $ne: excludeTransactionCode } } : {}),
      },
      {
        $set: {
          status: 'CANCELLED',
          processedBy: 'AUTO_UPGRADE_REPLACE',
          note: reason,
        },
      }
    );
  } catch {
    // Fallback to in-memory
  }

  const list = globalThis.__VIP_TRANSACTIONS__ || [];
  const now = new Date().toISOString();
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (
      t.userEmail.toLowerCase() === emailLower &&
      t.role === role &&
      t.status === 'COMPLETED' &&
      t.transactionCode !== excludeTransactionCode
    ) {
      list[i] = {
        ...t,
        status: 'CANCELLED',
        processedBy: 'AUTO_UPGRADE_REPLACE',
        note: reason,
        updatedAt: now,
      };
    }
  }
}

export async function updateVipTransactionStatus(params: {
  transactionCode: string;
  status: VipTransactionStatus;
  note?: string;
  processedBy?: string;
}): Promise<VipTransactionRecord | null> {
  const { transactionCode, status, note, processedBy = 'ADMIN' } = params;
  try {
    await dbConnect();
    const updated = await VipTransactionModel.findOneAndUpdate(
      { transactionCode },
      {
        $set: {
          status,
          processedBy,
          ...(note !== undefined ? { note } : {}),
        },
      },
      { new: true }
    ).lean();
    if (!updated) return null;
    return normalizeDoc(updated as unknown as Record<string, unknown>);
  } catch {
    const list = globalThis.__VIP_TRANSACTIONS__ || [];
    const idx = list.findIndex((t) => t.transactionCode === transactionCode);
    if (idx === -1) return null;
    list[idx] = {
      ...list[idx],
      status,
      processedBy,
      note: note !== undefined ? note : list[idx].note,
      updatedAt: new Date().toISOString(),
    };
    return list[idx];
  }
}

const METHOD_LABELS: Record<VipPaymentMethod, string> = {
  vnpay: 'Cổng VNPAY Sandbox',
  momo: 'Ví MoMo Sandbox',
  zalopay: 'Ví ZaloPay Sandbox',
  vietqr: 'Chuyển khoản VietQR',
  atm: 'Thẻ ATM / Napas',
  card: 'Thẻ Visa / Mastercard',
};

export function computeVipStats(transactions: VipTransactionRecord[]): VipStatsSummary {
  let completedCount = 0;
  let failedCount = 0;
  let highRiskCount = 0;
  let mediumRiskCount = 0;
  let totalRevenueCompleted = 0;
  let failedAmount = 0;
  let totalTrialDeducted = 0;
  let recruiterCount = 0;
  let candidateCount = 0;

  const pkgMap = new Map<
    string,
    { packageId: string; packageName: string; count: number; completedCount: number; revenue: number }
  >();
  const methodMap = new Map<VipPaymentMethod, { count: number; revenue: number }>([
    ['vnpay', { count: 0, revenue: 0 }],
    ['momo', { count: 0, revenue: 0 }],
    ['zalopay', { count: 0, revenue: 0 }],
    ['vietqr', { count: 0, revenue: 0 }],
    ['atm', { count: 0, revenue: 0 }],
    ['card', { count: 0, revenue: 0 }],
  ]);

  for (const tx of transactions) {
    if (tx.role === 'Recruiter') recruiterCount++;
    else candidateCount++;

    if (tx.riskLevel === 'HIGH') highRiskCount++;
    else if (tx.riskLevel === 'MEDIUM') mediumRiskCount++;

    if (tx.status === 'COMPLETED') {
      completedCount++;
      totalRevenueCompleted += tx.finalPrice;
      totalTrialDeducted += tx.deductedFee;
    } else {
      failedCount++;
      failedAmount += tx.finalPrice;
    }

    const existingPkg = pkgMap.get(tx.packageId) || {
      packageId: tx.packageId,
      packageName: tx.packageName,
      count: 0,
      completedCount: 0,
      revenue: 0,
    };
    existingPkg.count++;
    if (tx.status === 'COMPLETED') {
      existingPkg.completedCount++;
      existingPkg.revenue += tx.finalPrice;
    }
    pkgMap.set(tx.packageId, existingPkg);

    const mStat = methodMap.get(tx.paymentMethod) || { count: 0, revenue: 0 };
    mStat.count++;
    if (tx.status === 'COMPLETED') {
      mStat.revenue += tx.finalPrice;
    }
    methodMap.set(tx.paymentMethod, mStat);
  }

  return {
    totalTransactions: transactions.length,
    completedCount,
    failedCount,
    highRiskCount,
    mediumRiskCount,
    totalRevenueCompleted,
    failedAmount,
    totalTrialDeducted,
    recruiterCount,
    candidateCount,
    revenueByPackage: Array.from(pkgMap.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count),
    revenueByMethod: (['vnpay', 'momo', 'zalopay', 'vietqr', 'atm', 'card'] as VipPaymentMethod[]).map((method) => ({
      method,
      label: METHOD_LABELS[method],
      count: methodMap.get(method)?.count || 0,
      revenue: methodMap.get(method)?.revenue || 0,
    })),
  };
}
