import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { JobModel, IJobDocument } from '@/lib/db/models/Job';
import { mockJobs, addMockJob } from '@/features/jobs/data/mockJobs';
import { pushNotification, pushUserNotification } from '@/lib/notifications/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();
    let jobs = await JobModel.find({}).sort({ createdAt: -1 });

    if (jobs.length === 0) {
      const formattedMock = mockJobs.map(({ id, ...rest }) => rest);
      jobs = (await JobModel.insertMany(formattedMock)) as unknown as IJobDocument[];
    }

    const data = jobs.map((j: IJobDocument) => ({
      id: j._id ? j._id.toString() : '',
      title: j.title,
      companyName: j.companyName || 'Doanh nghiệp Đối Tác',
      location: j.location,
      region: j.region || 'Miền Nam',
      employmentType: j.employmentType,
      salary: j.salary,
      description: j.description,
      requirements: j.requirements,
      benefits: j.benefits || '',
      deadline: j.deadline || '',
      status: j.status,
      applicationsCount: j.applicationsCount || 0,
      isUrgent: Boolean(j.isUrgent),
      isImmediate: Boolean(j.isImmediate),
      createdAt: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách tin tuyển dụng từ MongoDB Atlas thành công',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Jobs Error:', error);
    // Fallback: trả về mockJobs khi MongoDB không khả dụng (IP chưa whitelist, mất mạng, v.v.)
    console.log('Fallback: Đang trả về dữ liệu mockJobs local...');
    const fallbackData = mockJobs.map((j) => ({
      id: j.id,
      title: j.title,
      location: j.location,
      employmentType: j.employmentType,
      salary: j.salary,
      description: j.description,
      requirements: j.requirements,
      benefits: j.benefits || '',
      deadline: j.deadline || '',
      status: j.status,
      applicationsCount: j.applicationsCount,
      isUrgent: Boolean(j.isUrgent),
      isImmediate: Boolean(j.isImmediate),
      createdAt: j.createdAt,
    }));

    return NextResponse.json({
      success: true,
      message: 'Dữ liệu từ local mockJobs (MongoDB chưa kết nối được)',
      data: fallbackData,
      timestamp: new Date().toISOString(),
    });
  }
}

export async function POST(request: Request) {
  let body: any = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }

  try {
    await dbConnect();
    const newJob = await JobModel.create({
      ...body,
      status: 'Open',
      applicationsCount: 0,
    });

    // 🔔 Real-time push thông báo bài đăng tuyển dụng mới tới Admin
    try {
      pushNotification({
        title: 'Tin tuyển dụng mới đăng',
        message: `Công ty ${newJob.companyName || 'Doanh nghiệp'} vừa đăng tuyển vị trí "${newJob.title}" tại ${newJob.location}.`,
        type: 'job',
        link: '/admin-jobs',
      });
      pushUserNotification({
        title: `Việc làm mới: ${newJob.title}`,
        message: `${newJob.companyName || 'Doanh nghiệp'} đang tuyển tại ${newJob.location}. Xem ngay hoặc đối chiếu AI!`,
        type: 'job',
        link: `/tim-viec/${newJob.id}`,
      });
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Đã lưu tin tuyển dụng mới vào MongoDB Atlas',
      data: {
        id: newJob._id ? newJob._id.toString() : '',
        title: newJob.title,
        location: newJob.location,
        employmentType: newJob.employmentType,
        salary: newJob.salary,
        description: newJob.description,
        requirements: newJob.requirements,
        benefits: newJob.benefits || '',
        deadline: newJob.deadline || '',
        status: newJob.status,
        applicationsCount: newJob.applicationsCount,
        isUrgent: Boolean(newJob.isUrgent),
        isImmediate: Boolean(newJob.isImmediate),
        createdAt: newJob.createdAt ? new Date(newJob.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Create Job Error:', error);
    console.log('Fallback: Đang tạo tin tuyển dụng trực tiếp vào dữ liệu local mockJobs...');

    const createdMock = addMockJob({
      title: body.title || 'Vị trí tuyển dụng mới',
      location: body.location || 'Hồ Chí Minh',
      employmentType: body.employmentType || 'Full-time',
      salary: Number(body.salary) || 20000000,
      description: body.description || '',
      requirements: body.requirements || '',
      benefits: body.benefits || '',
      deadline: body.deadline || '',
      isUrgent: Boolean(body.isUrgent),
      isImmediate: Boolean(body.isImmediate),
    });

    // 🔔 Real-time push thông báo bài đăng tuyển dụng (fallback mode)
    try {
      pushNotification({
        title: 'Tin tuyển dụng mới đăng (Local)',
        message: `Vị trí "${createdMock.title}" tại ${createdMock.location} vừa được tạo thành công.`,
        type: 'job',
        link: '/admin-jobs',
      });
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Đăng tin tuyển dụng thành công (Chế độ Fallback Local)',
      data: createdMock,
      timestamp: new Date().toISOString(),
    });
  }
}
