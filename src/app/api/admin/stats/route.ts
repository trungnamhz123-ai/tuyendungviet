import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { UserModel } from '@/lib/db/models/User';
import { JobModel } from '@/lib/db/models/Job';
import { ApplicationModel } from '@/lib/db/models/Application';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();

    const [totalUsers, totalRecruiters, totalCandidates, totalJobs, totalApplications] =
      await Promise.all([
        UserModel.countDocuments(),
        UserModel.countDocuments({ role: 'Recruiter' }),
        UserModel.countDocuments({ role: 'Candidate' }),
        JobModel.countDocuments(),
        ApplicationModel.countDocuments(),
      ]);

    // Lấy thêm số lượng công việc đang mở (Open)
    const openJobs = await JobModel.countDocuments({ status: 'Open' });
    const closedJobs = await JobModel.countDocuments({ status: 'Closed' });

    // Lấy số lượng hồ sơ theo trạng thái
    const pendingApps = await ApplicationModel.countDocuments({ status: 'Pending' });
    const approvedApps = await ApplicationModel.countDocuments({ status: 'Approved' });
    const reviewedApps = await ApplicationModel.countDocuments({ status: 'Reviewed' });

    return NextResponse.json({
      success: true,
      message: 'Lấy dữ liệu thống kê thật từ MongoDB Atlas thành công',
      data: {
        totalUsers: totalUsers,
        totalRecruiters: totalRecruiters,
        totalCandidates: totalCandidates,
        totalJobs: totalJobs,
        openJobs: openJobs,
        closedJobs: closedJobs,
        totalApplications: totalApplications,
        pendingApps: pendingApps,
        approvedApps: approvedApps,
        reviewedApps: reviewedApps,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Stats Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi lấy dữ liệu thống kê từ MongoDB',
        data: {
          totalUsers: 0,
          totalRecruiters: 0,
          totalCandidates: 0,
          totalJobs: 0,
          openJobs: 0,
          closedJobs: 0,
          totalApplications: 0,
          pendingApps: 0,
          approvedApps: 0,
          reviewedApps: 0,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
