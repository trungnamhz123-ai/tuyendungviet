import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { JobModel } from '@/lib/db/models/Job';
import { ApplicationModel } from '@/lib/db/models/Application';
import {
  RecruiterPackageId,
  CandidatePackageId,
  getLiveRecruiterPackages,
  getLiveRecruiterPackageList,
  updateLiveRecruiterPackage,
  resetLiveRecruiterPackages,
  getLiveCandidatePackages,
  getLiveCandidatePackageList,
  updateLiveCandidatePackage,
  resetLiveCandidatePackages,
  getLivePaymentGatewayConfig,
  updateLivePaymentGatewayConfig,
  getLiveAiConfig,
  updateLiveAiConfig,
  getLiveSessionConfig,
  updateLiveSessionConfig,
  getLiveVoucherConfig,
  updateLiveVoucherConfig,
  getLiveAiTermsConfig,
  updateLiveAiTermsConfig,
  getLiveRecruiterTermsConfig,
  updateLiveRecruiterTermsConfig,
} from '@/lib/recruiter/packages';
import { GovernanceConfigModel } from '@/lib/db/models/GovernanceConfig';
import { listChatTickets } from '@/lib/chat/handoffStore';
import { listVipTransactions } from '@/lib/vip/transactionsStore';
import {
  syncPackagesFromDb,
  persistRecruiterPackageToDb,
  persistCandidatePackageToDb,
  persistPaymentGatewayToDb,
  resetAllPackagesInDb,
} from '@/lib/vip/packagesDb';

export const dynamic = 'force-dynamic';

export interface GovernanceAuditEntry {
  id: string;
  module: string;
  status: 'SUCCESS' | 'PENDING_ADMIN_APPROVAL' | 'BLOCKED' | 'NEED_DATA';
  summary: string;
  reason: string;
  actor: string;
  createdAt: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __GOVERNANCE_AUDIT_LOGS__: GovernanceAuditEntry[] | undefined;
}

if (!globalThis.__GOVERNANCE_AUDIT_LOGS__) {
  globalThis.__GOVERNANCE_AUDIT_LOGS__ = [
    {
      id: 'audit-init-1',
      module: 'Cấu hình AI & Danh mục chuẩn',
      status: 'SUCCESS',
      summary: 'Khởi tạo công thức xếp hạng mặc định: Final_Score = AI * 0.7 + Priority_Weight * 10 * 0.3 (Ngưỡng >= 40%).',
      reason: 'Thiết lập chuẩn vận hành ban đầu.',
      actor: 'SYSTEM',
      createdAt: new Date().toISOString(),
    },
  ];
}

function isAdminRequest(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie') || '';
  return /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookieHeader);
}

export async function GET() {
  let usersCount = 0;
  let recruitersCount = 0;
  let candidatesCount = 0;
  let jobsCount = 0;
  let applicationsCount = 0;
  let dbConnected = false;

  try {
    await dbConnect();
    dbConnected = true;
    const [uTotal, rTotal, cTotal, jTotal, aTotal] = await Promise.all([
      UserModel.countDocuments({}),
      UserModel.countDocuments({ role: 'Recruiter' }),
      UserModel.countDocuments({ role: 'Candidate' }),
      JobModel.countDocuments({}),
      ApplicationModel.countDocuments({}),
    ]);
    usersCount = uTotal;
    recruitersCount = rTotal;
    candidatesCount = cTotal;
    jobsCount = jTotal;
    applicationsCount = aTotal;

    const govDoc = await GovernanceConfigModel.findOne({ configKey: 'AI_GOVERNANCE_MAIN' }).lean();
    if (govDoc?.aiTerms) {
      updateLiveAiTermsConfig({
        requireAiConsent: Boolean(govDoc.aiTerms.requireAiConsent),
        policyVersion: govDoc.aiTerms.policyVersion || 'v3.4',
        title: govDoc.aiTerms.title || undefined,
        contentText: govDoc.aiTerms.contentText || undefined,
        checkboxLabel: govDoc.aiTerms.checkboxLabel || undefined,
        documentName: govDoc.aiTerms.documentName || undefined,
        documentUrl: govDoc.aiTerms.documentUrl || undefined,
        fullDocumentText: govDoc.aiTerms.fullDocumentText || undefined,
      });
    }
    if (govDoc?.recruiterTerms) {
      updateLiveRecruiterTermsConfig({
        requireRecruiterConsent: Boolean(govDoc.recruiterTerms.requireRecruiterConsent),
        policyVersion: govDoc.recruiterTerms.policyVersion || 'v1.0',
        title: govDoc.recruiterTerms.title || undefined,
        contentText: govDoc.recruiterTerms.contentText || undefined,
        checkboxLabel: govDoc.recruiterTerms.checkboxLabel || undefined,
        documentName: govDoc.recruiterTerms.documentName || undefined,
        documentUrl: govDoc.recruiterTerms.documentUrl || undefined,
        fullDocumentText: govDoc.recruiterTerms.fullDocumentText || undefined,
      });
    }
  } catch {
    dbConnected = false;
  }

  const currentTerms = getLiveAiTermsConfig();
  if (!currentTerms.fullDocumentText) {
    try {
      const defaultPath = path.join(process.cwd(), 'public', 'docs', 'dieu-khoan-su-dung-va-bao-mat-ai-v3.4.md');
      if (fs.existsSync(defaultPath)) {
        updateLiveAiTermsConfig({
          fullDocumentText: fs.readFileSync(defaultPath, 'utf8'),
          documentName: currentTerms.documentName || 'dieu-khoan-su-dung-va-bao-mat-ai-v3.4.md',
          documentUrl: currentTerms.documentUrl || '/docs/dieu-khoan-su-dung-va-bao-mat-ai-v3.4.md',
        });
      }
    } catch {
      // Ignore fs error
    }
  }

  const currentRecruiterTerms = getLiveRecruiterTermsConfig();
  if (!currentRecruiterTerms.fullDocumentText) {
    try {
      const defaultRecruiterPath = path.join(process.cwd(), 'public', 'docs', 'dieu-khoan-nha-tuyen-dung-v1.0.md');
      if (fs.existsSync(defaultRecruiterPath)) {
        updateLiveRecruiterTermsConfig({
          fullDocumentText: fs.readFileSync(defaultRecruiterPath, 'utf8'),
          documentName: currentRecruiterTerms.documentName || 'dieu-khoan-nha-tuyen-dung-v1.0.md',
          documentUrl: currentRecruiterTerms.documentUrl || '/docs/dieu-khoan-nha-tuyen-dung-v1.0.md',
        });
      }
    } catch {
      // Ignore fs error
    }
  }

  const chatTickets = listChatTickets();
  const pendingChatCount = chatTickets.filter((t) => t.status === 'PENDING_ADMIN').length;
  await syncPackagesFromDb();
  const { transactions: vipTransactions } = await listVipTransactions();

  return NextResponse.json({
    success: true,
    data: {
      dbConnected,
      metrics: {
        usersCount,
        recruitersCount,
        candidatesCount,
        jobsCount,
        applicationsCount,
        pendingChatCount,
        totalChatTickets: chatTickets.length,
        paymentTransactionsCount: vipTransactions.length,
      },
      packages: getLiveRecruiterPackageList(),
      candidatePackages: getLiveCandidatePackageList(),
      paymentGatewayConfig: getLivePaymentGatewayConfig(),
      aiRankingConfig: getLiveAiConfig(),
      sessionSecurity: getLiveSessionConfig(),
      voucherConfig: getLiveVoucherConfig(),
      aiTermsConfig: getLiveAiTermsConfig(),
      recruiterTermsConfig: getLiveRecruiterTermsConfig(),
      auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
    },
  });
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json(
      {
        success: false,
        module: 'Quản trị Hệ thống & Bảo mật',
        status: 'BLOCKED',
        summary: 'Từ chối thao tác: Chỉ tài khoản ADMIN đã xác thực mới được thay đổi cấu hình hoặc đối soát gói.',
        auditNote: 'Truy cập trái phép bị chặn bởi Admin Governance Guard.',
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'update_session_config') {
      const enableAutoLogout = body.enableAutoLogout !== undefined ? Boolean(body.enableAutoLogout) : true;
      const enableRememberMe = body.enableRememberMe !== undefined ? Boolean(body.enableRememberMe) : true;
      const sessionTimeoutMinutes = Number(body.sessionTimeoutMinutes || 30);
      const reason = String(body.reason || 'Cập nhật thời gian tự động đăng xuất trên hệ thống.').trim();

      const updated = updateLiveSessionConfig({
        enableAutoLogout,
        enableRememberMe,
        sessionTimeoutMinutes,
      });

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Cấu hình Phiên & Tự động Đăng xuất',
        status: 'SUCCESS',
        summary: `Tự động đăng xuất: ${updated.enableAutoLogout ? `Bật (${updated.sessionTimeoutMinutes} phút)` : 'Tắt'} · Ghi nhớ đăng nhập: ${updated.enableRememberMe ? 'Cho phép' : 'Tắt'}.`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Cấu hình Phiên & Tự động Đăng xuất',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Đã áp dụng thời gian tự động đăng xuất ${updated.sessionTimeoutMinutes} phút toàn hệ thống.`,
        sessionSecurity: updated,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_voucher_config') {
      const current = getLiveVoucherConfig();
      let nextVouchers = [...current.vouchers];
      let nextShow = current.showVoucherBox;

      if (body.showVoucherBox !== undefined) {
        nextShow = Boolean(body.showVoucherBox);
      }

      if (body.addVoucher) {
        const code = String(body.addVoucher.code || '').trim().toUpperCase();
        const originalCode = String(body.addVoucher.originalCode || '').trim().toUpperCase();
        const discountVnd = Math.max(1000, Number(body.addVoucher.discountVnd || 0));
        const description = String(body.addVoucher.description || '').trim();
        if (!code) {
          return NextResponse.json(
            { success: false, message: 'Vui lòng nhập mã giảm giá hợp lệ.' },
            { status: 400 }
          );
        }
        const lookup = originalCode || code;
        const existingIdx = nextVouchers.findIndex((v) => v.code === lookup);
        if (existingIdx >= 0) {
          const prevActive = nextVouchers[existingIdx].isActive;
          nextVouchers[existingIdx] = { code, discountVnd, description, isActive: prevActive };
        } else {
          nextVouchers.unshift({ code, discountVnd, description, isActive: true });
        }
      }

      if (body.toggleCode) {
        const target = String(body.toggleCode).trim().toUpperCase();
        nextVouchers = nextVouchers.map((v) =>
          v.code === target ? { ...v, isActive: !v.isActive } : v
        );
      }

      if (body.deleteCode) {
        const target = String(body.deleteCode).trim().toUpperCase();
        nextVouchers = nextVouchers.filter((v) => v.code !== target);
      }

      const updated = updateLiveVoucherConfig({
        showVoucherBox: nextShow,
        vouchers: nextVouchers,
      });

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý Mã Giảm Giá / Voucher',
        status: 'SUCCESS',
        summary: `Ô mã giảm giá ở Cổng thanh toán: ${updated.showVoucherBox ? 'Đang HIỆN' : 'Đang ẨN'} · Tổng ${updated.vouchers.length} mã.`,
        reason: String(body.reason || 'Cập nhật cấu hình mã giảm giá.'),
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý Mã Giảm Giá / Voucher',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: 'Đã đồng bộ cấu hình mã giảm giá lên Cổng Thanh Toán.',
        voucherConfig: updated,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_ai_config') {
      const aiScoreWeight = Number(body.aiScoreWeight);
      const priorityWeightFactor = Number(body.priorityWeightFactor);
      const minMatchThreshold = Number(body.minMatchThreshold);
      const vipMinMatchThreshold = Number(body.vipMinMatchThreshold ?? minMatchThreshold);
      const aiTemperature = Number(body.aiTemperature ?? 0.6);
      const maxReplySentences = Number(body.maxReplySentences ?? 5);
      const enableStrictGuardrail = body.enableStrictGuardrail !== undefined ? Boolean(body.enableStrictGuardrail) : true;
      const enableAutoAdminHandoff = body.enableAutoAdminHandoff !== undefined ? Boolean(body.enableAutoAdminHandoff) : true;
      const enableTrialDeduction = body.enableTrialDeduction !== undefined ? Boolean(body.enableTrialDeduction) : true;
      const customSystemPromptNote = String(body.customSystemPromptNote || '').trim();
      const reason = String(body.reason || '').trim();

      if (!reason) {
        return NextResponse.json(
          {
            success: false,
            module: 'Cấu hình AI & Danh mục chuẩn',
            status: 'BLOCKED',
            summary: 'Bắt buộc nhập lý do thay đổi cấu hình AI để ghi nhận Audit Log.',
          },
          { status: 400 }
        );
      }

      if (Math.abs(aiScoreWeight + priorityWeightFactor - 1) > 0.01) {
        return NextResponse.json(
          {
            success: false,
            module: 'Cấu hình AI & Danh mục chuẩn',
            status: 'BLOCKED',
            summary: 'Tổng trọng số AI_Matching_Score và Priority_Weight phải bằng 1.0.',
          },
          { status: 400 }
        );
      }

      const updatedAi = updateLiveAiConfig({
        aiScoreWeight,
        priorityWeightFactor,
        minMatchThreshold: Math.max(0, Math.min(100, minMatchThreshold)),
        vipMinMatchThreshold: Math.max(0, Math.min(100, vipMinMatchThreshold)),
        aiTemperature: Math.max(0, Math.min(1, Number.isFinite(aiTemperature) ? aiTemperature : 0.6)),
        maxReplySentences: Math.max(1, Math.min(15, Number.isFinite(maxReplySentences) ? Math.round(maxReplySentences) : 5)),
        enableStrictGuardrail,
        enableAutoAdminHandoff,
        enableTrialDeduction,
        customSystemPromptNote,
        updatedBy: 'ADMIN',
      });

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Cấu hình AI & Danh mục chuẩn',
        status: 'SUCCESS',
        summary: `Cập nhật AI (${updatedAi.aiScoreWeight}/${updatedAi.priorityWeightFactor}), Ngưỡng >= ${updatedAi.minMatchThreshold}% (VIP >= ${updatedAi.vipMinMatchThreshold}%), Temp=${updatedAi.aiTemperature}, Guardrail=${updatedAi.enableStrictGuardrail ? 'Bật' : 'Tắt'}, Khấu trừ Trial=${updatedAi.enableTrialDeduction ? 'Bật' : 'Tắt'}.`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Cấu hình AI & Danh mục chuẩn',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Đã ghi nhận Audit Log (${entry.id}) — Lý do: ${reason}`,
        data: updatedAi,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_package') {
      const packageId = body.packageId as RecruiterPackageId;
      const liveMap = getLiveRecruiterPackages();
      if (!packageId || !liveMap[packageId]) {
        return NextResponse.json(
          { success: false, status: 'NEED_DATA', summary: 'Mã gói dịch vụ không hợp lệ.' },
          { status: 400 }
        );
      }

      const reason = String(body.reason || '').trim();
      if (!reason) {
        return NextResponse.json(
          {
            success: false,
            module: 'Quản lý gói dịch vụ & Niêm yết',
            status: 'BLOCKED',
            summary: 'Bắt buộc nhập lý do chỉnh sửa giá / điều kiện gói để ghi nhận Audit Log.',
          },
          { status: 400 }
        );
      }

      const priceVnd = Math.max(0, Math.round(Number(body.priceVnd ?? liveMap[packageId].priceVnd)));
      const priceLabel =
        String(body.priceLabel || '').trim() ||
        `${priceVnd.toLocaleString('vi-VN')} VNĐ / ${liveMap[packageId].durationDays === 7 ? '7 ngày' : 'tháng'}`;
      const priorityWeight = Math.max(0.1, Number(body.priorityWeight ?? liveMap[packageId].priorityWeight));
      const maxActiveJobs =
        body.maxActiveJobs === null || body.maxActiveJobs === ''
          ? null
          : Math.max(0, Math.round(Number(body.maxActiveJobs)));
      const aiJdLimit =
        body.aiJdLimit === null || body.aiJdLimit === ''
          ? null
          : Math.max(0, Math.round(Number(body.aiJdLimit)));
      const aiCvScoringLimit =
        body.aiCvScoringLimit === null || body.aiCvScoringLimit === ''
          ? null
          : Math.max(0, Math.round(Number(body.aiCvScoringLimit)));
      const pushTopPerDay = Math.max(0, Math.round(Number(body.pushTopPerDay ?? liveMap[packageId].pushTopPerDay)));
      const talentUnlockLimit = Math.max(0, Math.round(Number(body.talentUnlockLimit ?? liveMap[packageId].talentUnlockLimit)));
      const highlights = Array.isArray(body.highlights)
        ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
        : liveMap[packageId].highlights;

      const updatedPkg = updateLiveRecruiterPackage(packageId, {
        name: String(body.name || liveMap[packageId].name).trim(),
        priceVnd,
        priceLabel,
        badgeLabel: String(body.badgeLabel || liveMap[packageId].badgeLabel).trim(),
        priorityWeight,
        maxActiveJobs,
        pushTopPerDay,
        talentUnlockLimit,
        aiJdLimit,
        aiCvScoringLimit,
        requiresVerifiedBusiness: Boolean(body.requiresVerifiedBusiness),
        isPaymentEnabled:
          body.isPaymentEnabled !== undefined
            ? Boolean(body.isPaymentEnabled)
            : liveMap[packageId].isPaymentEnabled !== false,
        highlights,
        expiryBehavior: String(body.expiryBehavior || liveMap[packageId].expiryBehavior).trim(),
      });
      await persistRecruiterPackageToDb(updatedPkg);

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý gói dịch vụ & Niêm yết',
        status: 'SUCCESS',
        summary: `Cập nhật gói ${updatedPkg.id}: ${updatedPkg.priceLabel} · ${updatedPkg.isPaymentEnabled !== false ? 'Mở thanh toán' : 'Tạm đóng thanh toán'} · Hệ số ${updatedPkg.priorityWeight}.`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý gói dịch vụ & Niêm yết',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Đã đồng bộ giá & trạng thái thanh toán lên /goi-vip (${entry.id}).`,
        packages: getLiveRecruiterPackageList(),
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'toggle_package_payment') {
      const targetType = body.targetType === 'candidate' ? 'candidate' : 'recruiter';
      const isPaymentEnabled = Boolean(body.isPaymentEnabled);
      const reason = String(body.reason || (isPaymentEnabled ? 'Mở lại cổng thanh toán cho gói.' : 'Tạm đóng thanh toán gói dịch vụ.')).trim();

      if (targetType === 'candidate') {
        const pkgId = body.packageId as CandidatePackageId;
        const candMap = getLiveCandidatePackages();
        if (!pkgId || !candMap[pkgId]) {
          return NextResponse.json({ success: false, status: 'NEED_DATA', summary: 'Mã gói ứng viên không hợp lệ.' }, { status: 400 });
        }
        const updated = updateLiveCandidatePackage(pkgId, { isPaymentEnabled });
        await persistCandidatePackageToDb(updated);
        const entry: GovernanceAuditEntry = {
          id: `audit-${Date.now()}`,
          module: 'Đóng / Mở Thanh toán Gói',
          status: 'SUCCESS',
          summary: `${isPaymentEnabled ? 'Mở thanh toán' : 'Đóng thanh toán'} gói Ứng viên ${updated.name} (${updated.id}).`,
          reason,
          actor: 'ADMIN',
          createdAt: new Date().toISOString(),
        };
        globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);
        return NextResponse.json({
          success: true,
          status: 'SUCCESS',
          summary: entry.summary,
          auditNote: `Audit Log ${entry.id} đã lưu.`,
          candidatePackages: getLiveCandidatePackageList(),
          auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
        });
      }

      const pkgId = body.packageId as RecruiterPackageId;
      const recMap = getLiveRecruiterPackages();
      if (!pkgId || !recMap[pkgId]) {
        return NextResponse.json({ success: false, status: 'NEED_DATA', summary: 'Mã gói nhà tuyển dụng không hợp lệ.' }, { status: 400 });
      }
      const updated = updateLiveRecruiterPackage(pkgId, { isPaymentEnabled });
      await persistRecruiterPackageToDb(updated);
      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Đóng / Mở Thanh toán Gói',
        status: 'SUCCESS',
        summary: `${isPaymentEnabled ? 'Mở thanh toán' : 'Đóng thanh toán'} gói NTD ${updated.id} (${updated.name}).`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);
      return NextResponse.json({
        success: true,
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Audit Log ${entry.id} đã lưu.`,
        packages: getLiveRecruiterPackageList(),
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_candidate_package') {
      const pkgId = body.packageId as CandidatePackageId;
      const candMap = getLiveCandidatePackages();
      if (!pkgId || !candMap[pkgId]) {
        return NextResponse.json({ success: false, status: 'NEED_DATA', summary: 'Mã gói ứng viên không hợp lệ.' }, { status: 400 });
      }
      const reason = String(body.reason || 'Cập nhật thông tin gói VIP ứng viên.').trim();
      const monthlyPriceVnd = Math.max(0, Math.round(Number(body.monthlyPriceVnd ?? candMap[pkgId].monthlyPriceVnd)));
      const annualDiscountPct = Math.max(0, Math.min(90, Math.round(Number(body.annualDiscountPct ?? candMap[pkgId].annualDiscountPct))));
      const highlights = Array.isArray(body.highlights)
        ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
        : candMap[pkgId].highlights;

      const updated = updateLiveCandidatePackage(pkgId, {
        name: String(body.name || candMap[pkgId].name).trim(),
        badgeLabel: String(body.badgeLabel || candMap[pkgId].badgeLabel).trim(),
        monthlyPriceVnd,
        annualDiscountPct,
        isPaymentEnabled:
          body.isPaymentEnabled !== undefined ? Boolean(body.isPaymentEnabled) : candMap[pkgId].isPaymentEnabled,
        highlights,
      });
      await persistCandidatePackageToDb(updated);

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý gói VIP Ứng viên',
        status: 'SUCCESS',
        summary: `Cập nhật gói ${updated.name}: ${updated.monthlyPriceVnd.toLocaleString('vi-VN')}đ/tháng (Giảm năm ${updated.annualDiscountPct}%) · ${updated.isPaymentEnabled ? 'Mở bán' : 'Tạm đóng'}.`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);
      return NextResponse.json({
        success: true,
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Đã đồng bộ lên /goi-vip (${entry.id}).`,
        candidatePackages: getLiveCandidatePackageList(),
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_payment_gateway') {
      const current = getLivePaymentGatewayConfig();
      const updated = updateLivePaymentGatewayConfig({
        enableVnpay: body.enableVnpay !== undefined ? Boolean(body.enableVnpay) : current.enableVnpay,
        enableMomo: body.enableMomo !== undefined ? Boolean(body.enableMomo) : current.enableMomo,
        enableZalopay: body.enableZalopay !== undefined ? Boolean(body.enableZalopay) : current.enableZalopay,
        enableVietqr: body.enableVietqr !== undefined ? Boolean(body.enableVietqr) : current.enableVietqr,
        enableAtm: body.enableAtm !== undefined ? Boolean(body.enableAtm) : current.enableAtm,
        enableCard: body.enableCard !== undefined ? Boolean(body.enableCard) : current.enableCard,
        vietqrBankId: String(body.vietqrBankId ?? current.vietqrBankId).trim() || 'MB',
        vietqrBankName: String(body.vietqrBankName ?? current.vietqrBankName).trim(),
        vietqrAccountNo: String(body.vietqrAccountNo ?? current.vietqrAccountNo).trim(),
        vietqrAccountName: String(body.vietqrAccountName ?? current.vietqrAccountName).trim(),
        transferPrefix: String(body.transferPrefix ?? current.transferPrefix).trim().toUpperCase() || 'TDV',
        vnpayTmnCode: String(body.vnpayTmnCode ?? current.vnpayTmnCode).trim() || 'TDVVNP01',
        vnpayMerchantName: String(body.vnpayMerchantName ?? current.vnpayMerchantName).trim(),
        allowVatInvoice: body.allowVatInvoice !== undefined ? Boolean(body.allowVatInvoice) : current.allowVatInvoice,
        maintenanceNotice: String(body.maintenanceNotice ?? current.maintenanceNotice).trim(),
      });
      await persistPaymentGatewayToDb(updated);

      const reason = String(body.reason || 'Cập nhật thông tin tài khoản thụ hưởng & đóng/mở kênh thanh toán.').trim();
      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Cấu hình Cổng Thanh Toán',
        status: 'SUCCESS',
        summary: `Cập nhật cổng nạp: VNPAY=${updated.enableVnpay ? 'Mở' : 'Đóng'}, VietQR=${updated.enableVietqr ? 'Mở' : 'Đóng'} (${updated.vietqrBankId} - ${updated.vietqrAccountNo}), ATM=${updated.enableAtm ? 'Mở' : 'Đóng'}, Card=${updated.enableCard ? 'Mở' : 'Đóng'}.`,
        reason,
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Đã đồng bộ cấu hình cổng thanh toán lên /goi-vip (${entry.id}).`,
        paymentGatewayConfig: updated,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'reset_packages') {
      await resetAllPackagesInDb();
      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý gói dịch vụ & Niêm yết',
        status: 'SUCCESS',
        summary: 'Khôi phục toàn bộ gói NTD & Ứng viên về giá, điều kiện và trạng thái mở bán mặc định.',
        reason: String(body.reason || 'Khôi phục cấu hình chuẩn hệ thống.'),
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý gói dịch vụ & Niêm yết',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Audit Log ${entry.id} đã lưu.`,
        packages: getLiveRecruiterPackageList(),
        candidatePackages: getLiveCandidatePackageList(),
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_ai_terms') {
      let nextDocUrl = body.documentUrl !== undefined ? String(body.documentUrl) : undefined;
      const nextDocName = body.documentName !== undefined ? String(body.documentName) : undefined;
      const nextFullText = body.fullDocumentText !== undefined ? String(body.fullDocumentText) : undefined;

      // Lưu tệp điều khoản mới tải lên vào public/docs/ trên hệ thống
      if (nextDocName && (nextFullText || (nextDocUrl && nextDocUrl.startsWith('data:')))) {
        try {
          const docsDir = path.join(process.cwd(), 'public', 'docs');
          if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });
          const safeBase = nextDocName.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
          const targetFileName = safeBase || `dieu-khoan-${Date.now()}.md`;
          const targetPath = path.join(docsDir, targetFileName);
          if (nextDocUrl && nextDocUrl.startsWith('data:')) {
            const base64Part = nextDocUrl.split(',')[1] || '';
            fs.writeFileSync(targetPath, Buffer.from(base64Part, 'base64'));
          } else if (nextFullText) {
            fs.writeFileSync(targetPath, nextFullText, 'utf8');
          }
          nextDocUrl = `/docs/${targetFileName}`;
        } catch (fsErr) {
          console.warn('[Governance] Could not write uploaded terms file to public/docs:', fsErr);
        }
      }

      const updated = updateLiveAiTermsConfig({
        requireAiConsent: Boolean(body.requireAiConsent),
        policyVersion: body.policyVersion !== undefined ? String(body.policyVersion) : undefined,
        title: body.title !== undefined ? String(body.title) : undefined,
        contentText: body.contentText !== undefined ? String(body.contentText) : undefined,
        checkboxLabel: body.checkboxLabel !== undefined ? String(body.checkboxLabel) : undefined,
        documentName: nextDocName,
        documentUrl: nextDocUrl,
        fullDocumentText: nextFullText,
      });

      try {
        await dbConnect();
        await GovernanceConfigModel.findOneAndUpdate(
          { configKey: 'AI_GOVERNANCE_MAIN' },
          {
            $set: {
              aiTerms: {
                requireAiConsent: updated.requireAiConsent,
                policyVersion: updated.policyVersion,
                title: updated.title,
                contentText: updated.contentText,
                checkboxLabel: updated.checkboxLabel,
                documentName: updated.documentName || '',
                documentUrl: updated.documentUrl || '',
                fullDocumentText: updated.fullDocumentText || '',
              },
              updatedBy: 'ADMIN',
            },
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.warn('[Governance] Failed to persist aiTerms to MongoDB:', err);
      }

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý Điều khoản AI & Bảo mật dữ liệu',
        status: 'SUCCESS',
        summary: `Cập nhật Điều khoản AI (${updated.policyVersion}): Bắt buộc đồng ý = ${updated.requireAiConsent ? 'BẬT' : 'TẮT'}.`,
        reason: String(body.reason || 'Admin cập nhật nội dung & trạng thái điều khoản sử dụng AI.'),
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý Điều khoản AI & Bảo mật dữ liệu',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Audit Log ${entry.id} đã lưu.`,
        aiTermsConfig: updated,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'update_recruiter_terms') {
      let nextDocUrl = body.documentUrl !== undefined ? String(body.documentUrl) : undefined;
      const nextDocName = body.documentName !== undefined ? String(body.documentName) : undefined;
      const nextFullText = body.fullDocumentText !== undefined ? String(body.fullDocumentText) : undefined;

      if (nextDocName && (nextFullText || (nextDocUrl && nextDocUrl.startsWith('data:')))) {
        try {
          const docsDir = path.join(process.cwd(), 'public', 'docs');
          if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });
          const safeBase = nextDocName.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-');
          const targetFileName = safeBase || `dieu-khoan-ntd-${Date.now()}.md`;
          const targetPath = path.join(docsDir, targetFileName);
          if (nextDocUrl && nextDocUrl.startsWith('data:')) {
            const base64Part = nextDocUrl.split(',')[1] || '';
            fs.writeFileSync(targetPath, Buffer.from(base64Part, 'base64'));
          } else if (nextFullText) {
            fs.writeFileSync(targetPath, nextFullText, 'utf8');
          }
          nextDocUrl = `/docs/${targetFileName}`;
        } catch (fsErr) {
          console.warn('[Governance] Could not write uploaded recruiter terms file to public/docs:', fsErr);
        }
      }

      const updated = updateLiveRecruiterTermsConfig({
        requireRecruiterConsent: Boolean(body.requireRecruiterConsent),
        policyVersion: body.policyVersion !== undefined ? String(body.policyVersion) : undefined,
        title: body.title !== undefined ? String(body.title) : undefined,
        contentText: body.contentText !== undefined ? String(body.contentText) : undefined,
        checkboxLabel: body.checkboxLabel !== undefined ? String(body.checkboxLabel) : undefined,
        documentName: nextDocName,
        documentUrl: nextDocUrl,
        fullDocumentText: nextFullText,
      });

      try {
        await dbConnect();
        await GovernanceConfigModel.findOneAndUpdate(
          { configKey: 'AI_GOVERNANCE_MAIN' },
          {
            $set: {
              recruiterTerms: {
                requireRecruiterConsent: updated.requireRecruiterConsent,
                policyVersion: updated.policyVersion,
                title: updated.title,
                contentText: updated.contentText,
                checkboxLabel: updated.checkboxLabel,
                documentName: updated.documentName || '',
                documentUrl: updated.documentUrl || '',
                fullDocumentText: updated.fullDocumentText || '',
              },
              updatedBy: 'ADMIN',
            },
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.warn('[Governance] Failed to persist recruiterTerms to MongoDB:', err);
      }

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý Điều khoản Nhà tuyển dụng',
        status: 'SUCCESS',
        summary: `Cập nhật Điều khoản Nhà tuyển dụng (${updated.policyVersion}): Bắt buộc đồng ý = ${updated.requireRecruiterConsent ? 'BẬT' : 'TẮT'}.`,
        reason: String(body.reason || 'Admin cập nhật nội dung & trạng thái điều khoản dành cho Nhà tuyển dụng.'),
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý Điều khoản Nhà tuyển dụng',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Audit Log ${entry.id} đã lưu.`,
        recruiterTermsConfig: updated,
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    if (action === 'verify_upgrade_deduction') {
      const fromPkg = body.fromPackage as RecruiterPackageId;
      const toPkg = body.toPackage as RecruiterPackageId;
      const isBusinessVerified = Boolean(body.isBusinessVerified);

      const liveMap = getLiveRecruiterPackages();
      const aiCfg = getLiveAiConfig();
      const fromCfg = liveMap[fromPkg];
      const toCfg = liveMap[toPkg];
      if (!fromCfg || !toCfg) {
        return NextResponse.json({ success: false, status: 'NEED_DATA', summary: 'Gói dịch vụ không hợp lệ.' }, { status: 400 });
      }

      if (toCfg.requiresVerifiedBusiness && !isBusinessVerified) {
        return NextResponse.json({
          success: false,
          module: 'Quản lý gói dịch vụ & Doanh thu',
          status: 'BLOCKED',
          summary: `Không thể kích hoạt ${toCfg.id}: Doanh nghiệp chưa hoàn tất xác thực eKYC / MST.`,
          auditNote: 'Điều kiện bắt buộc eKYC cho gói VIP đã được thực thi.',
        });
      }

      const eligibleDeduction =
        aiCfg.enableTrialDeduction &&
          fromCfg.durationDays === 7 &&
          toCfg.durationDays === 30 &&
          fromCfg.tier === toCfg.tier
          ? fromCfg.priceVnd
          : 0;
      const finalPayable = Math.max(0, toCfg.priceVnd - eligibleDeduction);

      const entry: GovernanceAuditEntry = {
        id: `audit-${Date.now()}`,
        module: 'Quản lý gói dịch vụ & Doanh thu',
        status: 'SUCCESS',
        summary: `Đối soát nâng cấp ${fromCfg.id} -> ${toCfg.id}: Khấu trừ ${eligibleDeduction.toLocaleString('vi-VN')} VNĐ, thực thu ${finalPayable.toLocaleString('vi-VN')} VNĐ.`,
        reason: 'Kiểm tra & xác nhận khấu trừ 100% phí dùng thử 7 ngày khi lên gói tháng tương ứng.',
        actor: 'ADMIN',
        createdAt: new Date().toISOString(),
      };
      globalThis.__GOVERNANCE_AUDIT_LOGS__!.unshift(entry);

      return NextResponse.json({
        success: true,
        module: 'Quản lý gói dịch vụ & Doanh thu',
        status: 'SUCCESS',
        summary: entry.summary,
        auditNote: `Audit Log ${entry.id} đã lưu.`,
        calculation: {
          originalPrice: toCfg.priceVnd,
          deductedTrialFee: eligibleDeduction,
          finalPayable,
        },
        auditLogs: globalThis.__GOVERNANCE_AUDIT_LOGS__,
      });
    }

    return NextResponse.json({ success: false, status: 'NEED_DATA', summary: 'Hành động không được hỗ trợ.' }, { status: 400 });
  } catch {
    return NextResponse.json({ success: false, status: 'BLOCKED', summary: 'Lỗi xử lý yêu cầu.' }, { status: 400 });
  }
}
