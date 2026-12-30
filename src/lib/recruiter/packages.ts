export type RecruiterPackageId =
  | 'STD_TRIAL_7D'
  | 'STD_MONTHLY_30D'
  | 'VIP_TRIAL_7D'
  | 'VIP_MONTHLY_30D';

export interface RecruiterPackageConfig {
  id: RecruiterPackageId;
  name: string;
  tier: 'STD' | 'VIP';
  durationDays: 7 | 30;
  priceVnd: number;
  priceLabel: string;
  maxActiveJobs: number | null; // null = không giới hạn
  priorityWeight: number;
  badgeLabel: string;
  requiresVerifiedBusiness: boolean;
  pushTopPerDay: number;
  aiJdLimit: number | null; // null = không giới hạn
  aiCvScoringLimit: number | null; // null = không giới hạn
  talentUnlockLimit: number;
  highlights: string[];
  expiryBehavior: string;
  isPaymentEnabled?: boolean;
}

export const RECRUITER_PACKAGES: Record<RecruiterPackageId, RecruiterPackageConfig> = {
  STD_TRIAL_7D: {
    id: 'STD_TRIAL_7D',
    name: 'Cơ bản - Dùng thử 7 ngày',
    tier: 'STD',
    durationDays: 7,
    priceVnd: 300_000,
    priceLabel: '300.000 VNĐ / 7 ngày',
    maxActiveJobs: 1,
    priorityWeight: 1.0,
    badgeLabel: 'Mới đăng',
    requiresVerifiedBusiness: false,
    pushTopPerDay: 0,
    aiJdLimit: 1,
    aiCvScoringLimit: 5,
    talentUnlockLimit: 0,
    highlights: [
      'Tối đa 1 tin hiển thị tiêu chuẩn (hệ số 1.0)',
      'AI tạo tối đa 1 JD & chấm tối đa 5 CV nộp vào',
      'Áp dụng 1 lần / tài khoản mới',
    ],
    expiryBehavior: 'Ẩn tin khi hết hạn, giữ nguyên dữ liệu hồ sơ đã nhận.',
  },
  STD_MONTHLY_30D: {
    id: 'STD_MONTHLY_30D',
    name: 'Cơ bản - Gói tháng 30 ngày',
    tier: 'STD',
    durationDays: 30,
    priceVnd: 1_500_000,
    priceLabel: '1.500.000 VNĐ / tháng',
    maxActiveJobs: 5,
    priorityWeight: 1.2,
    badgeLabel: 'Đang tuyển',
    requiresVerifiedBusiness: false,
    pushTopPerDay: 1,
    aiJdLimit: null,
    aiCvScoringLimit: null,
    talentUnlockLimit: 0,
    highlights: [
      'Tối đa 5 tin đồng thời (hệ số ưu tiên 1.2)',
      'Tự động đẩy top 1 lần/ngày',
      'AI tạo JD & chấm điểm toàn bộ CV không giới hạn',
    ],
    expiryBehavior: 'Hạ về giới hạn miễn phí khi hết hạn.',
  },
  VIP_TRIAL_7D: {
    id: 'VIP_TRIAL_7D',
    name: 'VIP - Dùng thử 7 ngày',
    tier: 'VIP',
    durationDays: 7,
    priceVnd: 900_000,
    priceLabel: '900.000 VNĐ / 7 ngày',
    maxActiveJobs: 2,
    priorityWeight: 1.8,
    badgeLabel: 'VIP',
    requiresVerifiedBusiness: true,
    pushTopPerDay: 1,
    aiJdLimit: null,
    aiCvScoringLimit: null,
    talentUnlockLimit: 3,
    highlights: [
      'Tối đa 2 tin VIP (hệ số 1.8), ghim Trang chủ & đầu ngành',
      'Đẩy top 1 lần/ngày giờ vàng, mở khóa Microsite VIP',
      'AI Priority Matching top 100 ứng viên (>85%) & mở 3 hồ sơ',
    ],
    expiryBehavior: 'Hạ tin về tiêu chuẩn, đóng băng giao diện Microsite VIP.',
  },
  VIP_MONTHLY_30D: {
    id: 'VIP_MONTHLY_30D',
    name: 'VIP - Gói tháng 30 ngày',
    tier: 'VIP',
    durationDays: 30,
    priceVnd: 5_000_000,
    priceLabel: '5.000.000 VNĐ / tháng',
    maxActiveJobs: null,
    priorityWeight: 2.5,
    badgeLabel: 'VIP Xác thực',
    requiresVerifiedBusiness: true,
    pushTopPerDay: 3,
    aiJdLimit: null,
    aiCvScoringLimit: null,
    talentUnlockLimit: 100,
    highlights: [
      'Không giới hạn tin (hệ số 2.5), ghim cao nhất Trang chủ',
      'Đẩy top 3 lần/ngày giờ vàng + Logo Thương hiệu hàng đầu',
      'Mở khóa 100 hồ sơ/tháng, Push/Email ứng viên & Báo cáo phễu',
    ],
    expiryBehavior: 'Hạ về tiêu chuẩn, đóng băng tài nguyên VIP đến khi gia hạn.',
  },
};

export const RECRUITER_PACKAGE_LIST: RecruiterPackageConfig[] = [
  RECRUITER_PACKAGES.STD_TRIAL_7D,
  RECRUITER_PACKAGES.STD_MONTHLY_30D,
  RECRUITER_PACKAGES.VIP_TRIAL_7D,
  RECRUITER_PACKAGES.VIP_MONTHLY_30D,
];

/**
 * Công thức xếp hạng tin:
 * Final_Score = (AI_Matching_Score * 0.7) + (Priority_Weight * 10 * 0.3)
 * Không đẩy tin VIP cho ứng viên có AI_Matching_Score < 40%.
 */
export function calculateJobRankingScore(
  aiMatchingScore: number,
  packageId: RecruiterPackageId
): { finalScore: number; allowVipPush: boolean } {
  const pkg = RECRUITER_PACKAGES[packageId];
  const allowVipPush = pkg.tier === 'VIP' ? aiMatchingScore >= 40 : true;
  const finalScore = Number((aiMatchingScore * 0.7 + pkg.priorityWeight * 10 * 0.3).toFixed(2));
  return { finalScore, allowVipPush };
}

export interface UpsellSuggestion {
  targetPackageId: RecruiterPackageId;
  title: string;
  message: string;
  payableAmountVnd: number;
  payableLabel: string;
}

export function getUpsellSuggestion(
  currentPackageId: RecruiterPackageId,
  options?: { daysUsed?: number; lockedHighMatchCandidates?: number; lowApplicantsInCompetitiveRole?: boolean }
): UpsellSuggestion | null {
  const daysUsed = options?.daysUsed ?? 5;
  const lockedHighMatch = options?.lockedHighMatchCandidates ?? 0;
  const lowApplicants = options?.lowApplicantsInCompetitiveRole ?? false;

  if (currentPackageId === 'STD_TRIAL_7D' && (daysUsed >= 5 || lockedHighMatch > 0)) {
    return {
      targetPackageId: 'STD_MONTHLY_30D',
      title: 'Nâng cấp Cơ bản tháng (Khấu trừ 100% phí Trial)',
      message:
        'Khấu trừ 100% phí dùng thử 300.000 VNĐ — nâng cấp lên Cơ bản 30 ngày (5 tin, đẩy top hằng ngày, chấm CV không giới hạn).',
      payableAmountVnd: 1_200_000,
      payableLabel: '1.200.000 VNĐ',
    };
  }

  if (currentPackageId === 'VIP_TRIAL_7D' && (daysUsed >= 5 || lockedHighMatch > 0)) {
    return {
      targetPackageId: 'VIP_MONTHLY_30D',
      title: 'Nâng cấp VIP tháng (Khấu trừ 100% phí Trial)',
      message:
        'Khấu trừ 100% phí dùng thử 900.000 VNĐ — mở khóa không giới hạn tin VIP (hệ số 2.5) và 100 hồ sơ/tháng.',
      payableAmountVnd: 4_100_000,
      payableLabel: '4.100.000 VNĐ',
    };
  }

  if (currentPackageId === 'STD_MONTHLY_30D' && lowApplicants) {
    return {
      targetPackageId: 'VIP_MONTHLY_30D',
      title: 'Đề xuất nâng cấp lên VIP Tháng',
      message:
        'Vị trí cạnh tranh cao đang ít ứng viên — nâng cấp VIP (hệ số 2.5, ghim Trang chủ, AI Push tệp phù hợp) chỉ bù phần chênh lệch.',
      payableAmountVnd: 3_500_000,
      payableLabel: '3.500.000 VNĐ/tháng',
    };
  }

  return null;
}

export interface AiGovernanceConfig {
  aiScoreWeight: number;
  priorityWeightFactor: number;
  minMatchThreshold: number;
  vipMinMatchThreshold: number;
  aiTemperature: number;
  maxReplySentences: number;
  enableStrictGuardrail: boolean;
  enableAutoAdminHandoff: boolean;
  enableTrialDeduction: boolean;
  customSystemPromptNote: string;
  updatedAt: string;
  updatedBy: string;
}

export const DEFAULT_AI_GOVERNANCE_CONFIG: AiGovernanceConfig = {
  aiScoreWeight: 0.7,
  priorityWeightFactor: 0.3,
  minMatchThreshold: 40,
  vipMinMatchThreshold: 40,
  aiTemperature: 0.6,
  maxReplySentences: 5,
  enableStrictGuardrail: true,
  enableAutoAdminHandoff: true,
  enableTrialDeduction: true,
  customSystemPromptNote: '',
  updatedAt: new Date().toISOString(),
  updatedBy: 'SYSTEM_DEFAULT',
};

declare global {
  // eslint-disable-next-line no-var
  var __RECRUITER_PACKAGES_STORE__: Record<RecruiterPackageId, RecruiterPackageConfig> | undefined;
  // eslint-disable-next-line no-var
  var __CANDIDATE_PACKAGES_STORE__: Record<CandidatePackageId, CandidatePackageConfig> | undefined;
  // eslint-disable-next-line no-var
  var __PAYMENT_GATEWAY_CONFIG__: PaymentGatewayConfig | undefined;
  // eslint-disable-next-line no-var
  var __AI_RANKING_CONFIG__: AiGovernanceConfig | undefined;
}

export type CandidatePackageId = 'CAND_VIP_PRO' | 'CAND_VIP_ULTIMATE';

export interface CandidatePackageConfig {
  id: CandidatePackageId;
  name: string;
  badgeLabel: string;
  monthlyPriceVnd: number;
  annualDiscountPct: number;
  highlights: string[];
  isFeatured: boolean;
  isPaymentEnabled: boolean;
}

export const DEFAULT_CANDIDATE_PACKAGES: Record<CandidatePackageId, CandidatePackageConfig> = {
  CAND_VIP_PRO: {
    id: 'CAND_VIP_PRO',
    name: 'VIP PRO AI',
    badgeLabel: 'ĐƯỢC CHỌN NHIỀU NHẤT',
    monthlyPriceVnd: 199_000,
    annualDiscountPct: 25,
    highlights: [
      'Không giới hạn tạo & xuất PDF chuẩn ATS',
      'AI tối ưu từ khóa JD & đẩy TOP hồ sơ',
      'Huy hiệu VIP Candidate trước Nhà tuyển dụng',
    ],
    isFeatured: true,
    isPaymentEnabled: true,
  },
  CAND_VIP_ULTIMATE: {
    id: 'CAND_VIP_ULTIMATE',
    name: 'VIP Ultimate',
    badgeLabel: 'Quản Lý & Chuyên Gia',
    monthlyPriceVnd: 499_000,
    annualDiscountPct: 25,
    highlights: [
      'Toàn bộ quyền lợi VIP PRO AI',
      'Cố vấn sự nghiệp 1-1 & Mock Interview AI',
      'Đưa hồ sơ vào Talent Pool VIP Top doanh nghiệp',
    ],
    isFeatured: false,
    isPaymentEnabled: true,
  },
};

export const CANDIDATE_PACKAGE_LIST: CandidatePackageConfig[] = [
  DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_PRO,
  DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_ULTIMATE,
];

export interface PaymentGatewayConfig {
  enableVnpay: boolean;
  enableMomo: boolean;
  enableZalopay: boolean;
  enableVietqr: boolean;
  enableAtm: boolean;
  enableCard: boolean;
  vietqrBankId: string;
  vietqrBankName: string;
  vietqrAccountNo: string;
  vietqrAccountName: string;
  transferPrefix: string;
  vnpayTmnCode: string;
  vnpayMerchantName: string;
  allowVatInvoice: boolean;
  maintenanceNotice: string;
  updatedAt: string;
}

export const DEFAULT_PAYMENT_GATEWAY_CONFIG: PaymentGatewayConfig = {
  enableVnpay: true,
  enableMomo: true,
  enableZalopay: true,
  enableVietqr: true,
  enableAtm: true,
  enableCard: true,
  vietqrBankId: 'MB',
  vietqrBankName: 'MB Bank (Ngân hàng Quân Đội)',
  vietqrAccountNo: '0888999686',
  vietqrAccountName: 'CONG TY CP TUYEN DUNG VIET',
  transferPrefix: 'TDV',
  vnpayTmnCode: 'TDVVNP01',
  vnpayMerchantName: 'CÔNG TY CP TUYỂN DỤNG VIỆT',
  allowVatInvoice: true,
  maintenanceNotice: '',
  updatedAt: new Date().toISOString(),
};

function cloneDefaultPackages(): Record<RecruiterPackageId, RecruiterPackageConfig> {
  return {
    STD_TRIAL_7D: { ...RECRUITER_PACKAGES.STD_TRIAL_7D, isPaymentEnabled: true, highlights: [...RECRUITER_PACKAGES.STD_TRIAL_7D.highlights] },
    STD_MONTHLY_30D: { ...RECRUITER_PACKAGES.STD_MONTHLY_30D, isPaymentEnabled: true, highlights: [...RECRUITER_PACKAGES.STD_MONTHLY_30D.highlights] },
    VIP_TRIAL_7D: { ...RECRUITER_PACKAGES.VIP_TRIAL_7D, isPaymentEnabled: true, highlights: [...RECRUITER_PACKAGES.VIP_TRIAL_7D.highlights] },
    VIP_MONTHLY_30D: { ...RECRUITER_PACKAGES.VIP_MONTHLY_30D, isPaymentEnabled: true, highlights: [...RECRUITER_PACKAGES.VIP_MONTHLY_30D.highlights] },
  };
}

function cloneDefaultCandidatePackages(): Record<CandidatePackageId, CandidatePackageConfig> {
  return {
    CAND_VIP_PRO: { ...DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_PRO, highlights: [...DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_PRO.highlights] },
    CAND_VIP_ULTIMATE: { ...DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_ULTIMATE, highlights: [...DEFAULT_CANDIDATE_PACKAGES.CAND_VIP_ULTIMATE.highlights] },
  };
}

export function getLiveCandidatePackages(): Record<CandidatePackageId, CandidatePackageConfig> {
  if (!globalThis.__CANDIDATE_PACKAGES_STORE__) {
    globalThis.__CANDIDATE_PACKAGES_STORE__ = cloneDefaultCandidatePackages();
  }
  return globalThis.__CANDIDATE_PACKAGES_STORE__;
}

export function getLiveCandidatePackageList(): CandidatePackageConfig[] {
  const map = getLiveCandidatePackages();
  return [map.CAND_VIP_PRO, map.CAND_VIP_ULTIMATE];
}

export function updateLiveCandidatePackage(
  id: CandidatePackageId,
  patch: Partial<CandidatePackageConfig>
): CandidatePackageConfig {
  const store = getLiveCandidatePackages();
  const current = store[id];
  const next: CandidatePackageConfig = {
    ...current,
    ...patch,
    id: current.id,
    highlights: Array.isArray(patch.highlights) ? patch.highlights : current.highlights,
  };
  store[id] = next;
  return next;
}

export function resetLiveCandidatePackages(): Record<CandidatePackageId, CandidatePackageConfig> {
  globalThis.__CANDIDATE_PACKAGES_STORE__ = cloneDefaultCandidatePackages();
  return globalThis.__CANDIDATE_PACKAGES_STORE__;
}

export function getLivePaymentGatewayConfig(): PaymentGatewayConfig {
  if (!globalThis.__PAYMENT_GATEWAY_CONFIG__) {
    globalThis.__PAYMENT_GATEWAY_CONFIG__ = { ...DEFAULT_PAYMENT_GATEWAY_CONFIG };
  }
  return globalThis.__PAYMENT_GATEWAY_CONFIG__;
}

export function updateLivePaymentGatewayConfig(patch: Partial<PaymentGatewayConfig>): PaymentGatewayConfig {
  const current = getLivePaymentGatewayConfig();
  const next: PaymentGatewayConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__PAYMENT_GATEWAY_CONFIG__ = next;
  return next;
}

export function isPackagePaymentOpen(packageId: string): boolean {
  const recMap = getLiveRecruiterPackages();
  if (packageId in recMap) {
    return recMap[packageId as RecruiterPackageId].isPaymentEnabled !== false;
  }
  const candMap = getLiveCandidatePackages();
  if (packageId in candMap) {
    return candMap[packageId as CandidatePackageId].isPaymentEnabled !== false;
  }
  const byCandName = Object.values(candMap).find((c) => c.name === packageId);
  if (byCandName) {
    return byCandName.isPaymentEnabled !== false;
  }
  return true;
}

export function isPaymentMethodOpen(method: 'vnpay' | 'momo' | 'zalopay' | 'vietqr' | 'atm' | 'card'): boolean {
  const cfg = getLivePaymentGatewayConfig();
  if (method === 'vnpay') return cfg.enableVnpay;
  if (method === 'momo') return cfg.enableMomo;
  if (method === 'zalopay') return cfg.enableZalopay;
  if (method === 'vietqr') return cfg.enableVietqr;
  if (method === 'atm') return cfg.enableAtm;
  return cfg.enableCard;
}

export function getLiveRecruiterPackages(): Record<RecruiterPackageId, RecruiterPackageConfig> {
  if (!globalThis.__RECRUITER_PACKAGES_STORE__) {
    globalThis.__RECRUITER_PACKAGES_STORE__ = cloneDefaultPackages();
  }
  return globalThis.__RECRUITER_PACKAGES_STORE__;
}

export function getLiveRecruiterPackageList(): RecruiterPackageConfig[] {
  const map = getLiveRecruiterPackages();
  return [map.STD_TRIAL_7D, map.STD_MONTHLY_30D, map.VIP_TRIAL_7D, map.VIP_MONTHLY_30D];
}

export function updateLiveRecruiterPackage(
  id: RecruiterPackageId,
  patch: Partial<RecruiterPackageConfig>
): RecruiterPackageConfig {
  const store = getLiveRecruiterPackages();
  const current = store[id];
  const next: RecruiterPackageConfig = {
    ...current,
    ...patch,
    id: current.id,
    tier: current.tier,
    durationDays: current.durationDays,
    highlights: Array.isArray(patch.highlights) ? patch.highlights : current.highlights,
  };
  store[id] = next;
  return next;
}

export function resetLiveRecruiterPackages(): Record<RecruiterPackageId, RecruiterPackageConfig> {
  globalThis.__RECRUITER_PACKAGES_STORE__ = cloneDefaultPackages();
  return globalThis.__RECRUITER_PACKAGES_STORE__;
}

export function getLiveAiConfig(): AiGovernanceConfig {
  if (!globalThis.__AI_RANKING_CONFIG__) {
    globalThis.__AI_RANKING_CONFIG__ = { ...DEFAULT_AI_GOVERNANCE_CONFIG };
  }
  return globalThis.__AI_RANKING_CONFIG__;
}

export function updateLiveAiConfig(patch: Partial<AiGovernanceConfig>): AiGovernanceConfig {
  const current = getLiveAiConfig();
  const next: AiGovernanceConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__AI_RANKING_CONFIG__ = next;
  return next;
}

export interface SessionSecurityConfig {
  enableAutoLogout: boolean;
  sessionTimeoutMinutes: number;
  enableRememberMe: boolean;
  updatedAt?: string;
}

export const DEFAULT_SESSION_SECURITY_CONFIG: SessionSecurityConfig = {
  enableAutoLogout: true,
  sessionTimeoutMinutes: 30,
  enableRememberMe: true,
};

declare global {
  // eslint-disable-next-line no-var
  var __SESSION_SECURITY_CONFIG__: SessionSecurityConfig | undefined;
}

export function getLiveSessionConfig(): SessionSecurityConfig {
  if (!globalThis.__SESSION_SECURITY_CONFIG__) {
    globalThis.__SESSION_SECURITY_CONFIG__ = { ...DEFAULT_SESSION_SECURITY_CONFIG };
  }
  return globalThis.__SESSION_SECURITY_CONFIG__;
}

export function updateLiveSessionConfig(patch: Partial<SessionSecurityConfig>): SessionSecurityConfig {
  const current = getLiveSessionConfig();
  const mins = Number(patch.sessionTimeoutMinutes ?? current.sessionTimeoutMinutes);
  const clampedMins = Number.isFinite(mins) ? Math.max(1, Math.min(1440, Math.round(mins))) : 30;
  const next: SessionSecurityConfig = {
    ...current,
    ...patch,
    sessionTimeoutMinutes: clampedMins,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__SESSION_SECURITY_CONFIG__ = next;
  return next;
}

export interface VoucherCodeItem {
  code: string;
  discountVnd: number;
  description?: string;
  isActive: boolean;
}

export interface VoucherGovernanceConfig {
  showVoucherBox: boolean;
  vouchers: VoucherCodeItem[];
  updatedAt?: string;
}

export const DEFAULT_VOUCHER_CONFIG: VoucherGovernanceConfig = {
  showVoucherBox: true,
  vouchers: [
    { code: 'VIP2025', discountVnd: 50000, description: 'Ưu đãi hội viên VIP 2025', isActive: true },
    { code: 'TDV50', discountVnd: 50000, description: 'Giảm 50.000đ mọi gói VIP', isActive: true },
    { code: 'TDV100', discountVnd: 100000, description: 'Giảm 100.000đ gói Doanh nghiệp', isActive: true },
  ],
};

declare global {
  // eslint-disable-next-line no-var
  var __VOUCHER_GOVERNANCE_CONFIG__: VoucherGovernanceConfig | undefined;
}

export function getLiveVoucherConfig(): VoucherGovernanceConfig {
  if (!globalThis.__VOUCHER_GOVERNANCE_CONFIG__) {
    globalThis.__VOUCHER_GOVERNANCE_CONFIG__ = {
      showVoucherBox: DEFAULT_VOUCHER_CONFIG.showVoucherBox,
      vouchers: DEFAULT_VOUCHER_CONFIG.vouchers.map((v) => ({ ...v })),
    };
  }
  return globalThis.__VOUCHER_GOVERNANCE_CONFIG__;
}

export function updateLiveVoucherConfig(patch: Partial<VoucherGovernanceConfig>): VoucherGovernanceConfig {
  const current = getLiveVoucherConfig();
  const next: VoucherGovernanceConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__VOUCHER_GOVERNANCE_CONFIG__ = next;
  return next;
}

export interface AiTermsConfig {
  requireAiConsent: boolean;
  policyVersion: string;
  title: string;
  contentText: string;
  checkboxLabel: string;
  documentName?: string;
  documentUrl?: string;
  fullDocumentText?: string;
  updatedAt?: string;
}

export const DEFAULT_AI_TERMS_CONFIG: AiTermsConfig = {
  requireAiConsent: true,
  policyVersion: 'v3.4',
  title: 'Điều khoản Sử dụng AI & Bảo vệ Dữ liệu Cá nhân (v3.4)',
  contentText:
    '• Mục đích xử lý: Đọc nội dung CV, bóc tách kỹ năng/kinh nghiệm và chấm điểm gợi ý việc làm phù hợp.\n' +
    '• Phạm vi dữ liệu & Đối tác AI: Chỉ gửi nội dung chuyên môn tới đối tác AI (Google Gemini / OpenAI); hệ thống lọc ẩn thông tin định danh nhạy cảm (SĐT, số CCCD, địa chỉ nhà riêng) trong phạm vi kỹ thuật phù hợp.\n' +
    '• Cam kết bảo mật: Không sử dụng dữ liệu CV của bạn để quảng cáo hay huấn luyện mô hình AI.\n' +
    '• Giá trị tham khảo & Quyền rút lại: Kết quả AI chỉ mang tính tham khảo; bạn có thể rút lại sự đồng ý bất kỳ lúc nào mà vẫn dùng được đầy đủ tính năng tìm việc thường.',
  checkboxLabel:
    'Tôi đã đọc, hiểu và đồng ý cho phép Tuyển Dụng Việt sử dụng Trí tuệ nhân tạo (AI) để quét CV và gợi ý việc làm.',
  documentName: 'dieu-khoan-su-dung-va-bao-mat-ai-v3.4.md',
  documentUrl: '/docs/dieu-khoan-su-dung-va-bao-mat-ai-v3.4.md',
  fullDocumentText: '',
};

declare global {
  // eslint-disable-next-line no-var
  var __AI_TERMS_CONFIG__: AiTermsConfig | undefined;
}

export function getLiveAiTermsConfig(): AiTermsConfig {
  if (!globalThis.__AI_TERMS_CONFIG__) {
    globalThis.__AI_TERMS_CONFIG__ = { ...DEFAULT_AI_TERMS_CONFIG };
  }
  return globalThis.__AI_TERMS_CONFIG__;
}

export function updateLiveAiTermsConfig(patch: Partial<AiTermsConfig>): AiTermsConfig {
  const current = getLiveAiTermsConfig();
  const nextFull = patch.fullDocumentText !== undefined ? String(patch.fullDocumentText) : current.fullDocumentText;
  const next: AiTermsConfig = {
    ...current,
    ...patch,
    policyVersion: String(patch.policyVersion ?? current.policyVersion).trim() || 'v3.4',
    title: String(patch.title ?? current.title).trim() || DEFAULT_AI_TERMS_CONFIG.title,
    contentText: String(patch.contentText ?? current.contentText).trim() || DEFAULT_AI_TERMS_CONFIG.contentText,
    checkboxLabel: String(patch.checkboxLabel ?? current.checkboxLabel).trim() || DEFAULT_AI_TERMS_CONFIG.checkboxLabel,
    documentName: patch.documentName !== undefined && String(patch.documentName).trim()
      ? String(patch.documentName)
      : current.documentName || DEFAULT_AI_TERMS_CONFIG.documentName,
    documentUrl: patch.documentUrl !== undefined && String(patch.documentUrl).trim()
      ? String(patch.documentUrl)
      : current.documentUrl || DEFAULT_AI_TERMS_CONFIG.documentUrl,
    fullDocumentText: nextFull,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__AI_TERMS_CONFIG__ = next;
  return next;
}

export interface RecruiterTermsConfig {
  requireRecruiterConsent: boolean;
  policyVersion: string;
  title: string;
  contentText: string;
  checkboxLabel: string;
  documentName?: string;
  documentUrl?: string;
  fullDocumentText?: string;
  updatedAt?: string;
}

export const DEFAULT_RECRUITER_TERMS_CONFIG: RecruiterTermsConfig = {
  requireRecruiterConsent: true,
  policyVersion: 'v1.0',
  title: 'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)',
  contentText:
    '• Tư cách & Xác thực doanh nghiệp: Nhà tuyển dụng cam kết cung cấp thông tin pháp lý (MST, ĐKKD, người đại diện) trung thực và chỉ hoạt động trong Cổng Nhà Tuyển Dụng.\n' +
    '• Chuẩn mực tin đăng & Chống thu phí trái phép: Tin tuyển dụng phải minh bạch, không phân biệt đối xử, nghiêm cấm thu phí của người lao động dưới mọi hình thức.\n' +
    '• Cam kết bảo mật hồ sơ ứng viên: Chỉ sử dụng hồ sơ và thông tin liên hệ ứng viên cho đúng mục đích tuyển dụng; nghiêm cấm mua bán, phát tán hoặc lưu trữ trái phép.\n' +
    '• Sử dụng AI & Gói dịch vụ: Kết quả AI hỗ trợ chỉ mang tính tham khảo; gói dịch vụ doanh nghiệp tách biệt hoàn toàn với ứng viên và áp dụng khấu trừ 100% phí dùng thử 7 ngày khi nâng cấp.',
  checkboxLabel:
    'Tôi đại diện hợp pháp cho Nhà tuyển dụng, đã đọc, hiểu và đồng ý toàn bộ Điều khoản tuyển dụng, Chính sách bảo vệ dữ liệu và Cam kết bảo mật hồ sơ ứng viên.',
  documentName: 'dieu-khoan-nha-tuyen-dung-v1.0.md',
  documentUrl: '/docs/dieu-khoan-nha-tuyen-dung-v1.0.md',
  fullDocumentText: '',
};

declare global {
  // eslint-disable-next-line no-var
  var __RECRUITER_TERMS_CONFIG__: RecruiterTermsConfig | undefined;
}

export function getLiveRecruiterTermsConfig(): RecruiterTermsConfig {
  if (!globalThis.__RECRUITER_TERMS_CONFIG__) {
    globalThis.__RECRUITER_TERMS_CONFIG__ = { ...DEFAULT_RECRUITER_TERMS_CONFIG };
  }
  return globalThis.__RECRUITER_TERMS_CONFIG__;
}

export function updateLiveRecruiterTermsConfig(patch: Partial<RecruiterTermsConfig>): RecruiterTermsConfig {
  const current = getLiveRecruiterTermsConfig();
  const nextFull = patch.fullDocumentText !== undefined ? String(patch.fullDocumentText) : current.fullDocumentText;
  const next: RecruiterTermsConfig = {
    ...current,
    ...patch,
    policyVersion: String(patch.policyVersion ?? current.policyVersion).trim() || 'v1.0',
    title: String(patch.title ?? current.title).trim() || DEFAULT_RECRUITER_TERMS_CONFIG.title,
    contentText: String(patch.contentText ?? current.contentText).trim() || DEFAULT_RECRUITER_TERMS_CONFIG.contentText,
    checkboxLabel:
      String(patch.checkboxLabel ?? current.checkboxLabel).trim() || DEFAULT_RECRUITER_TERMS_CONFIG.checkboxLabel,
    documentName:
      patch.documentName !== undefined && String(patch.documentName).trim()
        ? String(patch.documentName)
        : current.documentName || DEFAULT_RECRUITER_TERMS_CONFIG.documentName,
    documentUrl:
      patch.documentUrl !== undefined && String(patch.documentUrl).trim()
        ? String(patch.documentUrl)
        : current.documentUrl || DEFAULT_RECRUITER_TERMS_CONFIG.documentUrl,
    fullDocumentText: nextFull,
    updatedAt: new Date().toISOString(),
  };
  globalThis.__RECRUITER_TERMS_CONFIG__ = next;
  return next;
}
