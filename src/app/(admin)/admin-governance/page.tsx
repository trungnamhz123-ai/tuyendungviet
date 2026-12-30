'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  AiGovernanceConfig,
  RecruiterPackageConfig,
  RecruiterPackageId,
  VoucherCodeItem,
} from '@/lib/recruiter/packages';

interface GovernanceMetrics {
  usersCount: number;
  recruitersCount: number;
  candidatesCount: number;
  jobsCount: number;
  applicationsCount: number;
  pendingChatCount: number;
  totalChatTickets: number;
  paymentTransactionsCount: number;
}

interface AuditEntry {
  id: string;
  module: string;
  status: string;
  summary: string;
  reason: string;
  actor: string;
  createdAt: string;
}

export default function AdminGovernancePage() {
  const [dbConnected, setDbConnected] = useState(false);
  const [metrics, setMetrics] = useState<GovernanceMetrics | null>(null);
  const [packages, setPackages] = useState<RecruiterPackageConfig[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  // AI config form
  const [aiWeight, setAiWeight] = useState(0.7);
  const [pkgWeight, setPkgWeight] = useState(0.3);
  const [minThreshold, setMinThreshold] = useState(40);
  const [vipMinThreshold, setVipMinThreshold] = useState(40);
  const [aiTemperature, setAiTemperature] = useState(0.6);
  const [maxReplySentences, setMaxReplySentences] = useState(5);
  const [enableStrictGuardrail, setEnableStrictGuardrail] = useState(true);
  const [enableAutoAdminHandoff, setEnableAutoAdminHandoff] = useState(true);
  const [enableTrialDeduction, setEnableTrialDeduction] = useState(true);
  const [customSystemPromptNote, setCustomSystemPromptNote] = useState('');
  const [configReason, setConfigReason] = useState('');

  // AI Terms & Privacy Consent Management state (Dành cho Ứng viên)
  const [requireAiConsent, setRequireAiConsent] = useState(true);
  const [policyVersion, setPolicyVersion] = useState('v3.4');
  const [termsTitle, setTermsTitle] = useState('Điều khoản Sử dụng AI & Bảo vệ Dữ liệu Cá nhân (v3.4)');
  const [termsContentText, setTermsContentText] = useState('');
  const [termsCheckboxLabel, setTermsCheckboxLabel] = useState('');
  const [termsDocName, setTermsDocName] = useState('');
  const [termsDocUrl, setTermsDocUrl] = useState('');
  const [termsFullText, setTermsFullText] = useState('');
  const [showTermsPreviewModal, setShowTermsPreviewModal] = useState(false);
  const [termsReason, setTermsReason] = useState('');
  const [savingTerms, setSavingTerms] = useState(false);

  // Recruiter Terms & Privacy Consent Management state (Dành cho Nhà tuyển dụng)
  const [requireRecruiterConsent, setRequireRecruiterConsent] = useState(true);
  const [recruiterPolicyVersion, setRecruiterPolicyVersion] = useState('v1.0');
  const [recruiterTermsTitle, setRecruiterTermsTitle] = useState(
    'Điều khoản Tuyển dụng, Bảo vệ Dữ liệu & Sử dụng AI dành cho Nhà tuyển dụng (v1.0)'
  );
  const [recruiterTermsContentText, setRecruiterTermsContentText] = useState('');
  const [recruiterTermsCheckboxLabel, setRecruiterTermsCheckboxLabel] = useState('');
  const [recruiterTermsDocName, setRecruiterTermsDocName] = useState('');
  const [recruiterTermsDocUrl, setRecruiterTermsDocUrl] = useState('');
  const [recruiterTermsFullText, setRecruiterTermsFullText] = useState('');
  const [showRecruiterTermsPreviewModal, setShowRecruiterTermsPreviewModal] = useState(false);
  const [recruiterTermsReason, setRecruiterTermsReason] = useState('');
  const [savingRecruiterTerms, setSavingRecruiterTerms] = useState(false);

  // Session Retimer & Remember Me config
  const [enableAutoLogout, setEnableAutoLogout] = useState(true);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState(30);
  const [enableRememberMe, setEnableRememberMe] = useState(true);
  const [savingSessionCfg, setSavingSessionCfg] = useState(false);

  // Voucher Management state
  const [showVoucherBox, setShowVoucherBox] = useState(true);
  const [vouchers, setVouchers] = useState<VoucherCodeItem[]>([]);
  const [editingVoucherCode, setEditingVoucherCode] = useState<string | null>(null);
  const [newVoucherCode, setNewVoucherCode] = useState('');
  const [newVoucherDiscount, setNewVoucherDiscount] = useState(50000);
  const [newVoucherDesc, setNewVoucherDesc] = useState('');
  const [savingVoucher, setSavingVoucher] = useState(false);

  // Package editor state
  const [editingPkg, setEditingPkg] = useState<RecruiterPackageConfig | null>(null);
  const [pkgHighlightsText, setPkgHighlightsText] = useState('');
  const [pkgEditReason, setPkgEditReason] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  // Upgrade deduction simulator
  const [fromPkg, setFromPkg] = useState<RecruiterPackageId>('VIP_TRIAL_7D');
  const [toPkg, setToPkg] = useState<RecruiterPackageId>('VIP_MONTHLY_30D');
  const [isEkycVerified, setIsEkycVerified] = useState(true);

  const [reportOutput, setReportOutput] = useState<{
    module: string;
    status: string;
    summary: string;
    auditNote: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/governance');
      const json = await res.json();
      if (json?.success && json.data) {
        setDbConnected(Boolean(json.data.dbConnected));
        setMetrics(json.data.metrics);
        setPackages(json.data.packages || []);
        setAuditLogs(json.data.auditLogs || []);
        if (json.data.sessionSecurity) {
          setEnableAutoLogout(Boolean(json.data.sessionSecurity.enableAutoLogout ?? true));
          setSessionTimeoutMinutes(Number(json.data.sessionSecurity.sessionTimeoutMinutes ?? 30));
          setEnableRememberMe(Boolean(json.data.sessionSecurity.enableRememberMe ?? true));
        }
        if (json.data.voucherConfig) {
          setShowVoucherBox(Boolean(json.data.voucherConfig.showVoucherBox ?? true));
          setVouchers(Array.isArray(json.data.voucherConfig.vouchers) ? json.data.voucherConfig.vouchers : []);
        }
        if (json.data.aiTermsConfig) {
          setRequireAiConsent(Boolean(json.data.aiTermsConfig.requireAiConsent ?? true));
          setPolicyVersion(String(json.data.aiTermsConfig.policyVersion || 'v3.4'));
          setTermsTitle(String(json.data.aiTermsConfig.title || ''));
          setTermsContentText(String(json.data.aiTermsConfig.contentText || ''));
          setTermsCheckboxLabel(String(json.data.aiTermsConfig.checkboxLabel || ''));
          setTermsDocName(String(json.data.aiTermsConfig.documentName || ''));
          setTermsDocUrl(String(json.data.aiTermsConfig.documentUrl || ''));
          setTermsFullText(String(json.data.aiTermsConfig.fullDocumentText || ''));
        }
        if (json.data.recruiterTermsConfig) {
          setRequireRecruiterConsent(Boolean(json.data.recruiterTermsConfig.requireRecruiterConsent ?? true));
          setRecruiterPolicyVersion(String(json.data.recruiterTermsConfig.policyVersion || 'v1.0'));
          setRecruiterTermsTitle(String(json.data.recruiterTermsConfig.title || ''));
          setRecruiterTermsContentText(String(json.data.recruiterTermsConfig.contentText || ''));
          setRecruiterTermsCheckboxLabel(String(json.data.recruiterTermsConfig.checkboxLabel || ''));
          setRecruiterTermsDocName(String(json.data.recruiterTermsConfig.documentName || ''));
          setRecruiterTermsDocUrl(String(json.data.recruiterTermsConfig.documentUrl || ''));
          setRecruiterTermsFullText(String(json.data.recruiterTermsConfig.fullDocumentText || ''));
        }
        if (json.data.aiRankingConfig) {
          const cfg = json.data.aiRankingConfig as AiGovernanceConfig;
          setAiWeight(cfg.aiScoreWeight);
          setPkgWeight(cfg.priorityWeightFactor);
          setMinThreshold(cfg.minMatchThreshold);
          setVipMinThreshold(cfg.vipMinMatchThreshold ?? cfg.minMatchThreshold);
          setAiTemperature(cfg.aiTemperature ?? 0.6);
          setMaxReplySentences(cfg.maxReplySentences ?? 5);
          setEnableStrictGuardrail(cfg.enableStrictGuardrail ?? true);
          setEnableAutoAdminHandoff(cfg.enableAutoAdminHandoff ?? true);
          setEnableTrialDeduction(cfg.enableTrialDeduction ?? true);
          setCustomSystemPromptNote(cfg.customSystemPromptNote ?? '');
        }
      }
    } catch { }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_ai_config',
        aiScoreWeight: aiWeight,
        priorityWeightFactor: pkgWeight,
        minMatchThreshold: minThreshold,
        vipMinMatchThreshold: vipMinThreshold,
        aiTemperature,
        maxReplySentences,
        enableStrictGuardrail,
        enableAutoAdminHandoff,
        enableTrialDeduction,
        customSystemPromptNote,
        reason: configReason,
      }),
    });
    const json = await res.json();
    setReportOutput({
      module: json.module || 'Cấu hình AI & Danh mục chuẩn',
      status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
      summary: json.summary,
      auditNote: json.auditNote || 'Kiểm tra quyền Admin và lý do thay đổi.',
    });
    if (json.auditLogs) setAuditLogs(json.auditLogs);
    if (json.success) setConfigReason('');
  };

  const openPackageEditor = (pkg: RecruiterPackageConfig) => {
    setEditingPkg({ ...pkg });
    setPkgHighlightsText((pkg.highlights || []).join('\n'));
    setPkgEditReason('');
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_package',
          packageId: editingPkg.id,
          name: editingPkg.name,
          priceVnd: editingPkg.priceVnd,
          priceLabel: editingPkg.priceLabel,
          badgeLabel: editingPkg.badgeLabel,
          priorityWeight: editingPkg.priorityWeight,
          maxActiveJobs: editingPkg.maxActiveJobs,
          pushTopPerDay: editingPkg.pushTopPerDay,
          talentUnlockLimit: editingPkg.talentUnlockLimit,
          aiJdLimit: editingPkg.aiJdLimit,
          aiCvScoringLimit: editingPkg.aiCvScoringLimit,
          requiresVerifiedBusiness: editingPkg.requiresVerifiedBusiness,
          highlights: pkgHighlightsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          expiryBehavior: editingPkg.expiryBehavior,
          reason: pkgEditReason,
        }),
      });
      const json = await res.json();
      setReportOutput({
        module: json.module || 'Quản lý gói dịch vụ & Niêm yết',
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.packages) setPackages(json.packages);
      if (json.auditLogs) setAuditLogs(json.auditLogs);
      if (json.success) {
        setEditingPkg(null);
        setPkgEditReason('');
      }
    } finally {
      setSavingPkg(false);
    }
  };

  const extractTermsSummaryFromText = (text: string, fallbackFileName: string) => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const headingLine = lines.find((l) => /^#\s+/.test(l));
    const versionMatch = text.match(/v\d+\.\d+(?:\.\d+)?/i);
    const extractedVersion = versionMatch ? versionMatch[0].toLowerCase() : policyVersion || 'v3.4';
    const extractedTitle = headingLine
      ? `${headingLine.replace(/^#+\s*/, '').trim()} (${extractedVersion})`
      : `Điều khoản & Chính sách AI (${extractedVersion})`;

    // Lấy các mục điều khoản chính (ưu tiên Chương IV / Điều / gạch đầu dòng)
    const sectionLines = lines
      .filter((l) => /^#{2,3}\s+(Điều|CHƯƠNG)\s+/i.test(l))
      .map((l) => `• ${l.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim()}`);
    const bulletLines = lines
      .filter((l) => /^[•\-\*]\s+/.test(l) && l.length > 20 && l.length < 220)
      .map((l) => `• ${l.replace(/^[•\-\*]\s+/, '').replace(/\*\*/g, '').trim()}`);

    const pickedBullets = (bulletLines.length >= 3 ? bulletLines.slice(0, 5) : sectionLines.slice(0, 5));
    const summary =
      pickedBullets.length > 0
        ? pickedBullets.join('\n')
        : text.slice(0, 600).trim();

    return {
      version: extractedVersion,
      title: extractedTitle,
      summary,
      checkbox: `Tôi đã đọc, hiểu và đồng ý toàn bộ ${fallbackFileName ? `(${fallbackFileName}) ` : ''}phiên bản ${extractedVersion} cho phép sử dụng AI phân tích CV và gợi ý việc làm.`,
    };
  };

  const handleUploadTermsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavingTerms(true);
    try {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.readAsDataURL(file);
      });

      let nextFullText = termsFullText;
      let nextVersion = policyVersion;
      let nextTitle = termsTitle;
      let nextSummary = termsContentText;
      let nextCheckbox = termsCheckboxLabel;

      if (/\.(md|txt)$/i.test(file.name)) {
        nextFullText = await file.text();
        const extracted = extractTermsSummaryFromText(nextFullText, file.name);
        nextVersion = extracted.version;
        nextTitle = extracted.title;
        nextSummary = extracted.summary;
        nextCheckbox = extracted.checkbox;
      }

      setTermsDocName(file.name);
      setTermsDocUrl(dataUrl);
      setTermsFullText(nextFullText);
      setPolicyVersion(nextVersion);
      setTermsTitle(nextTitle);
      setTermsContentText(nextSummary);
      setTermsCheckboxLabel(nextCheckbox);

      // Tự động lưu & cập nhật file mới lên hệ thống ngay sau khi tải lên
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_ai_terms',
          requireAiConsent,
          policyVersion: nextVersion,
          title: nextTitle,
          contentText: nextSummary,
          checkboxLabel: nextCheckbox,
          documentName: file.name,
          documentUrl: dataUrl,
          fullDocumentText: nextFullText,
          reason: `Tải lên và cập nhật file điều khoản mới: ${file.name} (${nextVersion})`,
        }),
      });
      const json = await res.json();
      if (json?.aiTermsConfig) {
        setTermsDocUrl(String(json.aiTermsConfig.documentUrl || dataUrl));
      }
      if (json?.auditLogs) setAuditLogs(json.auditLogs);
      setReportOutput({
        module: json.module || 'Quản lý Điều khoản AI & Bảo mật dữ liệu',
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: `Đã tải lên "${file.name}", tự động cập nhật tóm tắt và lưu lên hệ thống.`,
        auditNote: json.auditNote || '',
      });
    } finally {
      setSavingTerms(false);
      e.target.value = '';
    }
  };

  const handleSaveAiTerms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTerms(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_ai_terms',
          requireAiConsent,
          policyVersion,
          title: termsTitle,
          contentText: termsContentText,
          checkboxLabel: termsCheckboxLabel,
          documentName: termsDocName,
          documentUrl: termsDocUrl,
          fullDocumentText: termsFullText,
          reason: termsReason || 'Admin cập nhật điều khoản sử dụng AI.',
        }),
      });
      const json = await res.json();
      setReportOutput({
        module: json.module || 'Quản lý Điều khoản AI & Bảo mật dữ liệu',
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.auditLogs) setAuditLogs(json.auditLogs);
      if (json.success) setTermsReason('');
    } finally {
      setSavingTerms(false);
    }
  };

  const handleUploadRecruiterTermsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavingRecruiterTerms(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không thể đọc file'));
        reader.readAsDataURL(file);
      });

      const isTextLike = /\.(md|txt|csv|json)$/i.test(file.name) || file.type.startsWith('text/');
      let nextFullText = recruiterTermsFullText;
      if (isTextLike) {
        nextFullText = await file.text();
      } else {
        nextFullText = `Tệp điều khoản đính kèm: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB).`;
      }

      const verMatch = (file.name + ' ' + nextFullText).match(/v\d+(?:\.\d+)?/i);
      const nextVersion = verMatch ? verMatch[0].toLowerCase() : recruiterPolicyVersion;
      const headingLine = isTextLike
        ? nextFullText
            .split(/\r?\n/)
            .map((l) => l.replace(/^#+\s*/, '').trim())
            .find((l) => l.length > 8 && l.length <= 160)
        : undefined;
      const nextTitle = headingLine || recruiterTermsTitle;

      const bulletLines = isTextLike
        ? nextFullText
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter((l) => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l))
            .map((l) => '• ' + l.replace(/^([-*•]|\d+\.)\s+/, '').replace(/\*\*/g, ''))
            .filter((l) => l.length > 10)
            .slice(0, 4)
        : [];
      const nextSummary = bulletLines.length > 0 ? bulletLines.join('\n') : recruiterTermsContentText;

      setRecruiterTermsDocName(file.name);
      setRecruiterTermsDocUrl(dataUrl);
      setRecruiterTermsFullText(nextFullText);
      setRecruiterPolicyVersion(nextVersion);
      setRecruiterTermsTitle(nextTitle);
      setRecruiterTermsContentText(nextSummary);

      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_recruiter_terms',
          requireRecruiterConsent,
          policyVersion: nextVersion,
          title: nextTitle,
          contentText: nextSummary,
          checkboxLabel: recruiterTermsCheckboxLabel,
          documentName: file.name,
          documentUrl: dataUrl,
          fullDocumentText: nextFullText,
          reason: `Tải lên và cập nhật file điều khoản Nhà tuyển dụng mới: ${file.name} (${nextVersion})`,
        }),
      });
      const json = await res.json();
      if (json?.recruiterTermsConfig) {
        setRecruiterTermsDocUrl(String(json.recruiterTermsConfig.documentUrl || dataUrl));
      }
      if (json?.auditLogs) setAuditLogs(json.auditLogs);
      setReportOutput({
        module: json.module || 'Quản lý Điều khoản Nhà tuyển dụng',
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: `Đã tải lên "${file.name}" cho cổng Nhà tuyển dụng và lưu lên hệ thống.`,
        auditNote: json.auditNote || '',
      });
    } finally {
      setSavingRecruiterTerms(false);
      e.target.value = '';
    }
  };

  const handleSaveRecruiterTerms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRecruiterTerms(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_recruiter_terms',
          requireRecruiterConsent,
          policyVersion: recruiterPolicyVersion,
          title: recruiterTermsTitle,
          contentText: recruiterTermsContentText,
          checkboxLabel: recruiterTermsCheckboxLabel,
          documentName: recruiterTermsDocName,
          documentUrl: recruiterTermsDocUrl,
          fullDocumentText: recruiterTermsFullText,
          reason: recruiterTermsReason || 'Admin cập nhật điều khoản dành cho Nhà tuyển dụng.',
        }),
      });
      const json = await res.json();
      setReportOutput({
        module: json.module || 'Quản lý Điều khoản Nhà tuyển dụng',
        status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
        summary: json.summary,
        auditNote: json.auditNote || '',
      });
      if (json.auditLogs) setAuditLogs(json.auditLogs);
      if (json.success) setRecruiterTermsReason('');
    } finally {
      setSavingRecruiterTerms(false);
    }
  };

  const handleTogglePkgPayment = async (packageId: RecruiterPackageId, nextEnabled: boolean) => {
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_package_payment',
        targetType: 'recruiter',
        packageId,
        isPaymentEnabled: nextEnabled,
      }),
    });
    const json = await res.json();
    setReportOutput({
      module: 'Đóng / Mở Thanh toán Gói',
      status: json.status || (json.success ? 'SUCCESS' : 'BLOCKED'),
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
    if (json.packages) setPackages(json.packages);
    if (json.auditLogs) setAuditLogs(json.auditLogs);
  };

  const handleResetPackages = async () => {
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reset_packages',
        reason: 'Khôi phục bảng giá và điều kiện 4 gói về mặc định.',
      }),
    });
    const json = await res.json();
    setReportOutput({
      module: json.module || 'Quản lý gói dịch vụ & Niêm yết',
      status: json.status || 'SUCCESS',
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
    if (json.packages) setPackages(json.packages);
    if (json.auditLogs) setAuditLogs(json.auditLogs);
  };

  const handleVerifyUpgrade = async () => {
    const res = await fetch('/api/admin/governance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_upgrade_deduction',
        fromPackage: fromPkg,
        toPackage: toPkg,
        isBusinessVerified: isEkycVerified,
      }),
    });
    const json = await res.json();
    setReportOutput({
      module: json.module || 'Quản lý gói dịch vụ & Doanh thu',
      status: json.status || 'BLOCKED',
      summary: json.summary,
      auditNote: json.auditNote || '',
    });
    if (json.auditLogs) setAuditLogs(json.auditLogs);
  };

  const handleSaveSessionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSessionCfg(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_session_config',
          enableAutoLogout,
          sessionTimeoutMinutes,
          enableRememberMe,
          reason: `Admin cập nhật thời gian tự động đăng xuất (${sessionTimeoutMinutes} phút)`,
        }),
      });
      const json = await res.json();
      setReportOutput({
        module: json.module || 'Cấu hình Phiên & Tự động Đăng xuất',
        status: json.status || 'SUCCESS',
        summary: json.summary || 'Đã lưu cấu hình thời gian tự động đăng xuất.',
        auditNote: json.auditNote || '',
      });
      if (json.auditLogs) setAuditLogs(json.auditLogs);
    } finally {
      setSavingSessionCfg(false);
    }
  };

  const handleVoucherAction = async (payload: Record<string, unknown>) => {
    setSavingVoucher(true);
    try {
      const res = await fetch('/api/admin/governance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_voucher_config',
          ...payload,
        }),
      });
      const json = await res.json();
      if (json?.success && json.voucherConfig) {
        setShowVoucherBox(Boolean(json.voucherConfig.showVoucherBox));
        setVouchers(Array.isArray(json.voucherConfig.vouchers) ? json.voucherConfig.vouchers : []);
        if (json.auditLogs) setAuditLogs(json.auditLogs);
        setReportOutput({
          module: json.module || 'Quản lý Mã Giảm Giá / Voucher',
          status: json.status || 'SUCCESS',
          summary: json.summary || 'Đã cập nhật mã giảm giá.',
          auditNote: json.auditNote || '',
        });
      }
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVoucherCode.trim()) return;
    await handleVoucherAction({
      addVoucher: {
        originalCode: editingVoucherCode || undefined,
        code: newVoucherCode.trim().toUpperCase(),
        discountVnd: newVoucherDiscount,
        description: newVoucherDesc.trim(),
      },
      reason: editingVoucherCode
        ? `Chỉnh sửa mã giảm giá ${editingVoucherCode} -> ${newVoucherCode.trim().toUpperCase()} (-${newVoucherDiscount.toLocaleString('vi-VN')}đ)`
        : `Tạo mã giảm giá ${newVoucherCode.trim().toUpperCase()} (-${newVoucherDiscount.toLocaleString('vi-VN')}đ)`,
    });
    setEditingVoucherCode(null);
    setNewVoucherCode('');
    setNewVoucherDiscount(50000);
    setNewVoucherDesc('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Điều phối Gói dịch vụ, Cấu hình AI &amp; Audit Log
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Số liệu thực từ hệ thống ({dbConnected ? 'MongoDB đang kết nối' : 'Chế độ cục bộ'})
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer self-start"
        >
          Đồng bộ dữ liệu
        </button>
      </div>

      {/* Branch Sub-pages Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { href: '/admin-packages', title: 'Quản lý Gói dịch vụ', desc: 'Sửa giá, niêm yết & eKYC' },
          { href: '/admin-ai-config', title: 'Cấu hình AI & Guardrail', desc: 'Trọng số, ngưỡng & bảo mật' },
          { href: '/admin-vip-stats', title: 'Thống kê nạp VIP', desc: 'Biểu đồ & bảng doanh thu' },
          { href: '/admin-vip-risks', title: 'Dự báo rủi ro VIP', desc: 'Cảnh báo lỗi & rủi ro AI' },
          { href: '/admin-audit-log', title: 'Nhật ký Bảo mật', desc: 'Audit Log vận hành' },
        ].map((branch) => (
          <Link
            key={branch.href}
            href={branch.href}
            className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 flex flex-col gap-1"
          >
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{branch.title} →</span>
            <span className="text-xs text-zinc-600 dark:text-zinc-400">{branch.desc}</span>
          </Link>
        ))}
      </div>

      {/* Output Format Banner */}
      {reportOutput && (
        <div role="status" className="p-5 rounded-xl bg-zinc-900 text-zinc-100 border border-zinc-800 space-y-1.5 text-xs">
          <div>
            <strong>Module xử lý:</strong> {reportOutput.module}
          </div>
          <div>
            <strong>Trạng thái thực thi:</strong>{' '}
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-medium">{reportOutput.status}</span>
          </div>
          <div>
            <strong>Tóm tắt kết quả:</strong> {reportOutput.summary}
          </div>
          <div className="text-zinc-300">
            <strong>Audit Log:</strong> {reportOutput.auditNote}
          </div>
        </div>
      )}

      {/* Real System Metrics */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Người dùng thực (DB)</div>
            <div className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">{metrics.usersCount}</div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 tabular-nums">
              {metrics.candidatesCount} Ứng viên · {metrics.recruitersCount} NTD
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Tin tuyển dụng &amp; Ứng tuyển</div>
            <div className="text-2xl font-semibold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">{metrics.jobsCount} tin</div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 tabular-nums">{metrics.applicationsCount} hồ sơ đã nộp</div>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Hàng đợi Chatbox QTV</div>
            <div className="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{metrics.pendingChatCount} chờ</div>
            <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 tabular-nums">Tổng {metrics.totalChatTickets} phiên ghi nhận</div>
          </div>
          <Link
            href="/admin-vip-stats"
            className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors duration-150 block"
          >
            <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Giao dịch thanh toán</div>
            <div className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {metrics.paymentTransactionsCount}
            </div>
            <div className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-0.5">Xem thống kê nạp VIP →</div>
          </Link>
        </div>
      )}

      {/* 2-Column Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 4 Packages & Upgrade Deduction Verifier */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200/80 dark:border-zinc-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              4 Gói dịch vụ, Giá niêm yết &amp; Điều kiện
            </h2>
            <button
              type="button"
              onClick={handleResetPackages}
              className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors duration-150 cursor-pointer"
            >
              Khôi phục giá mặc định
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {packages.map((pkg) => {
              const isOpen = pkg.isPaymentEnabled !== false;

              return (
                <div
                  key={pkg.id}
                  className={`p-4 rounded-2xl border space-y-1.5 flex flex-col justify-between ${isOpen
                    ? 'bg-pink-50/40 dark:bg-slate-800/60 border-pink-100 dark:border-slate-700'
                    : 'bg-gray-50 dark:bg-slate-800/40 border-rose-200 dark:border-rose-900/50 opacity-85'
                    }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-pink-700 dark:text-pink-300">{pkg.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                      >
                        {isOpen ? '🟢 Mở bán' : '🔴 Tạm đóng'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-gray-900 dark:text-white">{pkg.name}</div>
                    <div className="text-sm font-black text-pink-600">{pkg.priceLabel}</div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">
                      Hệ số {pkg.priorityWeight} · {pkg.maxActiveJobs === null ? 'Không giới hạn tin' : `Tối đa ${pkg.maxActiveJobs} tin`}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-slate-400">
                      {pkg.requiresVerifiedBusiness ? '🔒 Bắt buộc eKYC/MST' : 'Không yêu cầu eKYC'}
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePkgPayment(pkg.id, !isOpen)}
                      className={`py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${isOpen
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                        }`}
                    >
                      {isOpen ? '⏸ Đóng gói' : '▶ Mở gói'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPackageEditor(pkg)}
                      className="py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-pink-100 dark:hover:bg-slate-700 border border-pink-200 dark:border-slate-600 text-[11px] font-bold text-pink-700 dark:text-pink-300 cursor-pointer"
                    >
                      ✏️ Sửa gói
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Deduction Check */}
          <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 space-y-3">
            <h3 className="text-xs font-bold uppercase text-gray-600 dark:text-slate-300">
              Kiểm tra khấu trừ nâng cấp gói tháng
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={fromPkg}
                onChange={(e) => setFromPkg(e.target.value as RecruiterPackageId)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-semibold"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    Từ: {p.id} ({p.priceLabel})
                  </option>
                ))}
              </select>
              <select
                value={toPkg}
                onChange={(e) => setToPkg(e.target.value as RecruiterPackageId)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-semibold"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    Lên: {p.id} ({p.priceLabel})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isEkycVerified}
                onChange={(e) => setIsEkycVerified(e.target.checked)}
                className="w-4 h-4 accent-pink-600 rounded"
              />
              <span>Doanh nghiệp đã xác thực eKYC / MST</span>
            </label>
            <button
              type="button"
              onClick={handleVerifyUpgrade}
              className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer"
            >
              Xác nhận đối soát nâng cấp
            </button>
          </div>
        </div>

        {/* Right: AI Ranking & Guardrail Config */}
        <form
          onSubmit={handleSaveAiConfig}
          className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-4"
        >
          <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
            Cấu hình Tham số AI &amp; Guardrail
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Công thức: <code>Final_Score = AI * {aiWeight} + Priority_Weight * 10 * {pkgWeight}</code>
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Trọng số AI Match</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={aiWeight}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAiWeight(val);
                  setPkgWeight(Number((1 - val).toFixed(2)));
                }}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Trọng số Gói dịch vụ</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={pkgWeight}
                onChange={(e) => setPkgWeight(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Ngưỡng lọc AI Match (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={minThreshold}
                onChange={(e) => setMinThreshold(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Ngưỡng đẩy tin VIP (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={vipMinThreshold}
                onChange={(e) => setVipMinThreshold(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Độ sáng tạo AI (0.0 – 1.0)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                value={aiTemperature}
                onChange={(e) => setAiTemperature(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Số câu tối đa / trả lời</label>
              <input
                type="number"
                min="1"
                max="15"
                value={maxReplySentences}
                onChange={(e) => setMaxReplySentences(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-mono"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableStrictGuardrail}
                onChange={(e) => setEnableStrictGuardrail(e.target.checked)}
                className="w-4 h-4 accent-pink-600 rounded"
              />
              <span>Bật Guardrail chống lộ System Prompt / DB</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableAutoAdminHandoff}
                onChange={(e) => setEnableAutoAdminHandoff(e.target.checked)}
                className="w-4 h-4 accent-pink-600 rounded"
              />
              <span>Tự động chuyển tiếp QTV khi có khiếu nại / eKYC</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableTrialDeduction}
                onChange={(e) => setEnableTrialDeduction(e.target.checked)}
                className="w-4 h-4 accent-pink-600 rounded"
              />
              <span>Áp dụng khấu trừ 100% phí Trial khi nâng gói tháng</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Ghi chú hướng dẫn bổ sung cho AI Chatbox</label>
            <textarea
              rows={2}
              value={customSystemPromptNote}
              onChange={(e) => setCustomSystemPromptNote(e.target.value)}
              placeholder="VD: Thông báo ưu đãi tháng 11 hoặc lưu ý thời gian duyệt eKYC..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Lý do thay đổi (Bắt buộc cho Audit Log)</label>
            <input
              type="text"
              value={configReason}
              onChange={(e) => setConfigReason(e.target.value)}
              placeholder="VD: Điều chỉnh ngưỡng lọc ứng viên..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-bold cursor-pointer"
          >
            Lưu cấu hình AI &amp; Ghi Audit Log
          </button>
        </form>
      </div>

      {/* Audit Log */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-200/80 dark:border-slate-800 space-y-3">
        <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
          Nhật ký Bảo mật &amp; Vận hành (Audit Log)
        </h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <span className="font-bold text-pink-600">{log.module}</span> ·{' '}
                <span className="font-semibold">{log.summary}</span>
                <p className="text-[11px] text-gray-500 mt-0.5">Lý do: {log.reason}</p>
              </div>
              <span className="font-mono text-[10px] text-gray-400 shrink-0">
                {log.actor} · {new Date(log.createdAt).toLocaleString('vi-VN')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Cấu hình Thời gian Tự động Đăng xuất (Session Retimer & Ghi nhớ) */}
      <form
        onSubmit={handleSaveSessionConfig}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100 dark:border-slate-800 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>⏱️</span>
              <span>Cấu Hình Thời Gian Tự Động Đăng Xuất (Session Timeout &amp; Re-timer)</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              Thiết lập số phút không hoạt động trước khi tự động đăng xuất và quyền sử dụng chế độ Ghi nhớ đăng nhập.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSessionCfg}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            {savingSessionCfg ? 'Đang lưu...' : '💾 Lưu thời gian tự động đăng xuất'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/70 border border-pink-100 dark:border-slate-700 flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableAutoLogout}
              onChange={(e) => setEnableAutoLogout(e.target.checked)}
              className="w-4 h-4 accent-pink-600"
            />
            <div>
              <div className="font-bold text-gray-900 dark:text-white">Bật Session Re-timer tự động đăng xuất</div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                Đếm ngược khi người dùng không thao tác
              </div>
            </div>
          </label>

          <label className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/70 border border-pink-100 dark:border-slate-700 flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableRememberMe}
              onChange={(e) => setEnableRememberMe(e.target.checked)}
              className="w-4 h-4 accent-pink-600"
            />
            <div>
              <div className="font-bold text-gray-900 dark:text-white">Cho phép Ghi nhớ đăng nhập</div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                Nếu tắt, đóng tab/trình duyệt sẽ tự đăng xuất
              </div>
            </div>
          </label>

          <div className="p-4 rounded-xl bg-pink-50/40 dark:bg-slate-800/70 border border-pink-100 dark:border-slate-700 space-y-2">
            <label className="block font-bold text-gray-900 dark:text-white">
              Thời gian tự động đăng xuất (phút)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={1440}
                value={sessionTimeoutMinutes}
                onChange={(e) => setSessionTimeoutMinutes(Math.max(1, Number(e.target.value) || 1))}
                className="w-24 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-pink-200 dark:border-slate-600 font-mono font-bold text-sm"
              />
              <span className="text-gray-500 dark:text-slate-400 font-semibold">phút</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[1, 5, 15, 30, 60, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSessionTimeoutMinutes(m)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${sessionTimeoutMinutes === m
                    ? 'bg-pink-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                >
                  {m}p
                </button>
              ))}
            </div>
          </div>
        </div>
      </form>

      {/* Quản lý Điều khoản Sử dụng AI & Bảo vệ Dữ liệu */}
      <form
        onSubmit={handleSaveAiTerms}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>🛡️</span> Quản Lý Điều Khoản Sử Dụng AI &amp; Bảo Vệ Dữ Liệu (Dành cho Ứng viên)
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Áp dụng riêng cho Cổng Ứng viên (Web &amp; Mobile). Bắt buộc ứng viên đồng ý trước khi dùng AI quét CV &amp; gợi ý việc làm.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingTerms}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
          >
            {savingTerms ? 'Đang lưu...' : '💾 Lưu Điều khoản AI'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="md:col-span-2 p-4 rounded-xl bg-amber-50/50 dark:bg-slate-800/70 border border-amber-100 dark:border-slate-700 flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={requireAiConsent}
              onChange={(e) => setRequireAiConsent(e.target.checked)}
              className="w-4 h-4 accent-amber-600"
            />
            <div>
              <div className="font-bold text-gray-900 dark:text-white">
                Bắt buộc ứng viên đồng ý điều khoản trước khi quét CV bằng AI
              </div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                Nếu bật, API &amp; giao diện sẽ chặn gợi ý việc làm AI cho tới khi ứng viên xác nhận đồng ý.
              </div>
            </div>
          </label>

          <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-slate-800/70 border border-amber-100 dark:border-slate-700">
            <label className="block font-bold text-gray-900 dark:text-white mb-1.5">
              Phiên bản văn bản
            </label>
            <input
              type="text"
              value={policyVersion}
              onChange={(e) => setPolicyVersion(e.target.value)}
              placeholder="v3.4"
              className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-600 font-mono font-bold text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              Tiêu đề hộp thoại Điều khoản
            </label>
            <input
              type="text"
              value={termsTitle}
              onChange={(e) => setTermsTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              Nhãn Checkbox xác nhận của ứng viên
            </label>
            <input
              type="text"
              value={termsCheckboxLabel}
              onChange={(e) => setTermsCheckboxLabel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Nội dung tóm tắt điều khoản hiển thị cho ứng viên (mỗi gạch đầu dòng 1 dòng)
          </label>
          <textarea
            rows={4}
            value={termsContentText}
            onChange={(e) => setTermsContentText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 leading-relaxed"
          />
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Tệp điều khoản đính kèm (.md, .txt, .pdf, .docx) &amp; Xem trước điều khoản hiện tại
          </label>
          <div className="p-4 rounded-xl bg-amber-50/40 dark:bg-slate-800/70 border border-amber-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-gray-900 dark:text-white truncate">
                📄 {termsDocName || 'Chưa đính kèm tệp điều khoản'}
              </div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                {termsFullText
                  ? `Đã nạp nội dung toàn văn (${termsFullText.length.toLocaleString('vi-VN')} ký tự)`
                  : termsDocUrl
                  ? 'Đã có tệp đính kèm sẵn sàng tải xuống'
                  : 'Tải lên tệp .md / .txt / .pdf / .docx để ứng viên xem và tải về'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTermsPreviewModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-600 text-amber-700 dark:text-amber-300 font-bold hover:bg-amber-50 cursor-pointer"
              >
                👁️ Xem điều khoản đang có
              </button>
              {termsDocUrl && (
                <a
                  href={termsDocUrl}
                  download={termsDocName || `dieu-khoan-ai-${policyVersion}.md`}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-slate-200 font-bold hover:bg-gray-50"
                >
                  ⬇️ Tải file
                </a>
              )}
              <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1.5">
                <span>📤 Tải file điều khoản lên</span>
                <input
                  type="file"
                  accept=".md,.txt,.pdf,.doc,.docx"
                  onChange={handleUploadTermsFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Lý do điều chỉnh (ghi vào Audit Log)
          </label>
          <input
            type="text"
            value={termsReason}
            onChange={(e) => setTermsReason(e.target.value)}
            placeholder="VD: Cập nhật chính sách bảo vệ dữ liệu cá nhân theo Nghị định 356/2025/NĐ-CP..."
            className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
          />
        </div>
      </form>

      {/* Quản lý Điều khoản Tuyển dụng & Bảo mật Dữ liệu (Dành riêng cho Nhà tuyển dụng) */}
      <form
        onSubmit={handleSaveRecruiterTerms}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>🏢</span> Quản Lý Điều Khoản Tuyển Dụng &amp; Bảo Mật Dữ Liệu (Dành cho Nhà tuyển dụng)
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Áp dụng riêng cho Cổng Nhà Tuyển Dụng (tách biệt hoàn toàn với điều khoản Ứng viên). Bắt buộc doanh nghiệp đồng ý khi đăng ký và truy cập Cổng Nhà Tuyển Dụng.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingRecruiterTerms}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 shrink-0"
          >
            {savingRecruiterTerms ? 'Đang lưu...' : '💾 Lưu Điều khoản NTD'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="md:col-span-2 p-4 rounded-xl bg-indigo-50/50 dark:bg-slate-800/70 border border-indigo-100 dark:border-slate-700 flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={requireRecruiterConsent}
              onChange={(e) => setRequireRecruiterConsent(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <div>
              <div className="font-bold text-gray-900 dark:text-white">
                Bắt buộc Nhà tuyển dụng đồng ý điều khoản khi đăng ký &amp; sử dụng Cổng NTD
              </div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                Nếu bật, Nhà tuyển dụng phải xác nhận điều khoản doanh nghiệp trước khi hoàn tất đăng ký hoặc thao tác trên Cổng Nhà Tuyển Dụng.
              </div>
            </div>
          </label>

          <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-slate-800/70 border border-indigo-100 dark:border-slate-700">
            <label className="block font-bold text-gray-900 dark:text-white mb-1.5">
              Phiên bản văn bản (NTD)
            </label>
            <input
              type="text"
              value={recruiterPolicyVersion}
              onChange={(e) => setRecruiterPolicyVersion(e.target.value)}
              placeholder="v1.0"
              className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-600 font-mono font-bold text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              Tiêu đề Điều khoản Nhà tuyển dụng
            </label>
            <input
              type="text"
              value={recruiterTermsTitle}
              onChange={(e) => setRecruiterTermsTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              Nhãn Checkbox xác nhận của Nhà tuyển dụng
            </label>
            <input
              type="text"
              value={recruiterTermsCheckboxLabel}
              onChange={(e) => setRecruiterTermsCheckboxLabel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Nội dung tóm tắt hiển thị cho Nhà tuyển dụng (mỗi gạch đầu dòng 1 dòng)
          </label>
          <textarea
            rows={4}
            value={recruiterTermsContentText}
            onChange={(e) => setRecruiterTermsContentText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 leading-relaxed"
          />
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Toàn văn Điều khoản Nhà tuyển dụng (hiển thị trực tiếp khi NTD đọc để xác nhận)
          </label>
          <textarea
            rows={6}
            value={recruiterTermsFullText}
            onChange={(e) => setRecruiterTermsFullText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 leading-relaxed font-mono text-[11px]"
          />
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Tệp điều khoản đính kèm (.md, .txt, .pdf, .docx) &amp; Xem trước
          </label>
          <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-slate-800/70 border border-indigo-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold text-gray-900 dark:text-white truncate">
                📄 {recruiterTermsDocName || 'Chưa đính kèm tệp điều khoản NTD'}
              </div>
              <div className="text-[11px] text-gray-500 dark:text-slate-400">
                {recruiterTermsFullText
                  ? `Đã nạp nội dung toàn văn (${recruiterTermsFullText.length.toLocaleString('vi-VN')} ký tự)`
                  : 'Tải lên tệp .md / .txt / .pdf / .docx để cập nhật nhanh điều khoản Nhà tuyển dụng'}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRecruiterTermsPreviewModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-600 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-50 cursor-pointer"
              >
                👁️ Xem điều khoản NTD đang có
              </button>
              <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5">
                <span>📤 Tải file điều khoản NTD</span>
                <input
                  type="file"
                  accept=".md,.txt,.pdf,.doc,.docx"
                  onChange={handleUploadRecruiterTermsFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-bold text-gray-700 dark:text-slate-300 mb-1.5">
            Lý do điều chỉnh (ghi vào Audit Log)
          </label>
          <input
            type="text"
            value={recruiterTermsReason}
            onChange={(e) => setRecruiterTermsReason(e.target.value)}
            placeholder="VD: Cập nhật cam kết bảo mật hồ sơ ứng viên cho Nhà tuyển dụng..."
            className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
          />
        </div>
      </form>

      {/* Quản lý Mã Giảm Giá / Voucher */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-pink-100 dark:border-slate-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>🎟️</span>
              <span>Quản Lý Mã Giảm Giá / Voucher Cổng Thanh Toán</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              Tạo mã giảm giá mới hoặc bật/tắt hiển thị ô nhập mã giảm giá trên trang Cổng Thanh Toán.
            </p>
          </div>

          {/* Nút bật/tắt ẩn hoặc hiện ô mã giảm giá */}
          <button
            type="button"
            disabled={savingVoucher}
            onClick={() =>
              handleVoucherAction({
                showVoucherBox: !showVoucherBox,
                reason: !showVoucherBox
                  ? 'Bật hiển thị ô mã giảm giá ở Cổng thanh toán'
                  : 'Ẩn ô mã giảm giá ở Cổng thanh toán',
              })
            }
            className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${showVoucherBox
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
              : 'bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
              }`}
          >
            <span
              className={`w-8 h-4.5 rounded-full relative inline-flex items-center transition-colors p-0.5 ${showVoucherBox ? 'bg-emerald-500 justify-end' : 'bg-gray-400 justify-start'
                }`}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
            </span>
            <span>{showVoucherBox ? 'Đang HIỆN mã giảm giá' : 'Đang ẨN mã giảm giá'}</span>
          </button>
        </div>

        {/* Form tạo mã giảm giá */}
        <form onSubmit={handleCreateVoucher} className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-3">
            <label className="block font-bold mb-1">Mã giảm giá</label>
            <input
              type="text"
              value={newVoucherCode}
              onChange={(e) => setNewVoucherCode(e.target.value.toUpperCase())}
              placeholder="VD: SALE2025"
              required
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono uppercase"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-bold mb-1">Số tiền giảm (VNĐ)</label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={newVoucherDiscount}
              onChange={(e) => setNewVoucherDiscount(Math.max(1000, Number(e.target.value) || 1000))}
              required
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block font-bold mb-1">Mô tả ngắn</label>
            <input
              type="text"
              value={newVoucherDesc}
              onChange={(e) => setNewVoucherDesc(e.target.value)}
              placeholder="Ưu đãi dành cho..."
              className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            />
          </div>
          <div className="sm:col-span-2 flex items-end gap-1.5">
            <button
              type="submit"
              disabled={savingVoucher}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {editingVoucherCode ? '💾 Lưu sửa' : '+ Tạo mã'}
            </button>
            {editingVoucherCode && (
              <button
                type="button"
                onClick={() => {
                  setEditingVoucherCode(null);
                  setNewVoucherCode('');
                  setNewVoucherDiscount(50000);
                  setNewVoucherDesc('');
                }}
                className="py-2 px-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
                title="Hủy sửa"
              >
                ✕
              </button>
            )}
          </div>
        </form>

        {/* Danh sách mã giảm giá */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {vouchers.map((v) => (
            <div
              key={v.code}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${v.isActive
                ? 'bg-pink-50/40 dark:bg-slate-800/80 border-pink-200 dark:border-slate-700'
                : 'bg-gray-50 dark:bg-slate-900 border-gray-200 dark:border-slate-800 opacity-70'
                }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-pink-600 dark:text-pink-400">{v.code}</span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    -{v.discountVnd.toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate mt-0.5">
                  {v.description || 'Mã giảm giá VIP'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() => {
                    setEditingVoucherCode(v.code);
                    setNewVoucherCode(v.code);
                    setNewVoucherDiscount(v.discountVnd);
                    setNewVoucherDesc(v.description || '');
                  }}
                  className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer hover:bg-indigo-100"
                  title="Chỉnh sửa mã"
                >
                  ✏️ Sửa
                </button>
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() =>
                    handleVoucherAction({
                      toggleCode: v.code,
                      reason: `${v.isActive ? 'Tắt' : 'Bật'} mã giảm giá ${v.code}`,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${v.isActive
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-gray-200 text-gray-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                >
                  {v.isActive ? 'Đang bật' : 'Đã tắt'}
                </button>
                <button
                  type="button"
                  disabled={savingVoucher}
                  onClick={() =>
                    handleVoucherAction({
                      deleteCode: v.code,
                      reason: `Xóa mã giảm giá ${v.code}`,
                    })
                  }
                  className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] font-bold cursor-pointer hover:bg-rose-600 hover:text-white"
                  title="Xóa mã"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PREVIEW CURRENT AI TERMS MODAL */}
      {showTermsPreviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-slate-800 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  {termsTitle || 'Điều khoản Sử dụng AI & Bảo vệ Dữ liệu'}
                </h3>
                <p className="text-xs text-gray-500">
                  Phiên bản: {policyVersion} · {termsDocName || 'Nội dung cấu hình trực tiếp'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsPreviewModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {termsFullText || termsContentText || 'Chưa có nội dung điều khoản.'}
            </div>
            <div className="px-6 py-3.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-gray-50/70 dark:bg-slate-800/60">
              {termsDocUrl ? (
                <a
                  href={termsDocUrl}
                  download={termsDocName || `dieu-khoan-ai-${policyVersion}`}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  ⬇️ Tải xuống tệp điều khoản
                </a>
              ) : (
                <span className="text-xs text-gray-400">Chưa có tệp đính kèm tải xuống</span>
              )}
              <button
                type="button"
                onClick={() => setShowTermsPreviewModal(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW CURRENT RECRUITER TERMS MODAL */}
      {showRecruiterTermsPreviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-indigo-200 dark:border-slate-800 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                  {recruiterTermsTitle || 'Điều khoản Tuyển dụng & Bảo mật Dữ liệu (Nhà tuyển dụng)'}
                </h3>
                <p className="text-xs text-gray-500">
                  Phiên bản: {recruiterPolicyVersion} · {recruiterTermsDocName || 'Nội dung cấu hình trực tiếp'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRecruiterTermsPreviewModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {recruiterTermsFullText || recruiterTermsContentText || 'Chưa có nội dung điều khoản Nhà tuyển dụng.'}
            </div>
            <div className="px-6 py-3.5 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-gray-50/70 dark:bg-slate-800/60">
              <button
                type="button"
                onClick={() => setShowRecruiterTermsPreviewModal(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chỉnh sửa Giá, Niêm yết & Điều kiện Gói */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePackage}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl p-6 border border-pink-100 dark:border-slate-700 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-pink-600">{editingPkg.id}</span>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  Chỉnh sửa Giá Niêm Yết &amp; Điều Kiện Gói
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Tên gói hiển thị</label>
                <input
                  type="text"
                  value={editingPkg.name}
                  onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nhãn Badge</label>
                <input
                  type="text"
                  value={editingPkg.badgeLabel}
                  onChange={(e) => setEditingPkg({ ...editingPkg, badgeLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Giá niêm yết (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={editingPkg.priceVnd}
                  onChange={(e) => {
                    const price = Number(e.target.value);
                    setEditingPkg({
                      ...editingPkg,
                      priceVnd: price,
                      priceLabel: `${price.toLocaleString('vi-VN')} VNĐ / ${editingPkg.durationDays === 7 ? '7 ngày' : 'tháng'}`,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nhãn giá niêm yết</label>
                <input
                  type="text"
                  value={editingPkg.priceLabel}
                  onChange={(e) => setEditingPkg({ ...editingPkg, priceLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Hệ số ưu tiên (Priority Weight)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={editingPkg.priorityWeight}
                  onChange={(e) => setEditingPkg({ ...editingPkg, priorityWeight: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Số tin tối đa (để trống = không giới hạn)</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.maxActiveJobs ?? ''}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      maxActiveJobs: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Không giới hạn"
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Số lần đẩy top / ngày</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.pushTopPerDay}
                  onChange={(e) => setEditingPkg({ ...editingPkg, pushTopPerDay: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Giới hạn mở khóa hồ sơ</label>
                <input
                  type="number"
                  min="0"
                  value={editingPkg.talentUnlockLimit}
                  onChange={(e) => setEditingPkg({ ...editingPkg, talentUnlockLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={editingPkg.requiresVerifiedBusiness}
                onChange={(e) =>
                  setEditingPkg({ ...editingPkg, requiresVerifiedBusiness: e.target.checked })
                }
                className="w-4 h-4 accent-pink-600 rounded"
              />
              <span>Điều kiện bắt buộc xác thực doanh nghiệp (eKYC / MST)</span>
            </label>

            <div className="text-xs">
              <label className="block font-bold mb-1">Quyền lợi niêm yết (mỗi dòng 1 mục)</label>
              <textarea
                rows={3}
                value={pkgHighlightsText}
                onChange={(e) => setPkgHighlightsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="text-xs">
              <label className="block font-bold mb-1">Xử lý khi hết hạn gói</label>
              <input
                type="text"
                value={editingPkg.expiryBehavior}
                onChange={(e) => setEditingPkg({ ...editingPkg, expiryBehavior: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="text-xs">
              <label className="block font-bold mb-1">Lý do điều chỉnh (Bắt buộc cho Audit Log)</label>
              <input
                type="text"
                value={pkgEditReason}
                onChange={(e) => setPkgEditReason(e.target.value)}
                placeholder="VD: Điều chỉnh giá khuyến mãi quý 4..."
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingPkg}
                className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingPkg ? 'Đang lưu...' : 'Lưu & Đồng bộ ngay'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
