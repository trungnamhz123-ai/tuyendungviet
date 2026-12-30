import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { JobModel } from '@/lib/db/models/Job';
import { ApplicationModel } from '@/lib/db/models/Application';
import { listVipTransactions, getUserVipSummary } from '@/lib/vip/transactionsStore';
import { getUserWallet } from '@/lib/vip/walletStore';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: { id: string } }
) {
  const cookieHeader = request.headers.get('cookie') || '';
  const isAdminCookie = /(?:^|;\s*)(?:admin_user_role|user_role)=Admin(?:;|$)/.test(cookieHeader);
  if (!isAdminCookie) {
    return NextResponse.json(
      { success: false, message: 'Chỉ Admin mới có quyền tra cứu chi tiết tài khoản.' },
      { status: 403 }
    );
  }

  try {
    await dbConnect();
    const { id } = context.params;
    const user = await UserModel.findById(id).select('-otpCode -otpExpiresAt').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Không tìm thấy tài khoản trong hệ thống.' },
        { status: 404 }
      );
    }

    const emailRegex = new RegExp(`^${String(user.email).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    const [jobsCount, applicationsCount, vipRes, wallet] = await Promise.all([
      JobModel.countDocuments({ $or: [{ postedBy: emailRegex }, { companyName: user.companyName || '__NONE__' }] }),
      ApplicationModel.countDocuments({ candidateEmail: emailRegex }),
      listVipTransactions(),
      getUserWallet(String(user.email)),
    ]);
    const vipSummary = getUserVipSummary(String(user.email), vipRes.transactions);

    return NextResponse.json({
      success: true,
      data: {
        id: String(user._id),
        email: user.email,
        role: user.role,
        status: user.status,
        fullName: user.fullName || '',
        phone: user.phone || '',
        isVerified: Boolean(user.isVerified),
        allowedPortals: user.allowedPortals || [],
        permissionAuditLogs: user.permissionAuditLogs || [],
        // Doanh nghiệp & Giấy phép
        companyName: user.companyName || '',
        taxCode: user.taxCode || '',
        licenseNumber: user.licenseNumber || '',
        licenseFileUrl: user.licenseFileUrl || '',
        companyAddress: user.companyAddress || '',
        industry: user.industry || '',
        employeeScale: user.employeeScale || '',
        website: user.website || '',
        // Hồ sơ ứng viên & CV
        title: user.title || '',
        location: user.location || '',
        bio: user.bio || '',
        skills: user.skills || '',
        experience: user.experience || '',
        education: user.education || '',
        cv: user.cv || null,
        aiConsent: user.aiConsent || { accepted: false, policyVersion: 'v3.4' },
        recruiterTermsConsent: user.recruiterTermsConsent || { accepted: false, policyVersion: 'v1.0' },
        aiEvaluation: user.aiEvaluation || null,
        vipSummary: {
          hasActiveVip: vipSummary.hasActiveVip,
          activeVip: vipSummary.activeVip,
          recentTransactions: vipSummary.userTransactions.slice(0, 5),
        },
        wallet,
        // Hoạt động
        jobsCount,
        applicationsCount,
        createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
        updatedAt: user.updatedAt ? new Date(user.updatedAt).toISOString() : null,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi tra cứu thông tin tài khoản.',
      },
      { status: 500 }
    );
  }
}
