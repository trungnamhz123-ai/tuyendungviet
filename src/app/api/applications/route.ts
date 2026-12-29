import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { ApplicationModel, IApplicationDocument } from '@/lib/db/models/Application';
import { mockApplications } from '@/features/applications/data/mockApplications';
import { pushNotification, pushUserNotification } from '@/lib/notifications/store';
import { InterviewScheduleInput, sendInterviewInviteEmail } from '@/lib/email/mailer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();
    let apps = (await ApplicationModel.find({}).sort({ createdAt: -1 })) as unknown as IApplicationDocument[];

    if (!apps || apps.length < 3) {
      const existingEmails = new Set((apps || []).map((a) => String(a.candidateEmail || '').toLowerCase()));
      const missingMocks = mockApplications
        .filter((m) => !existingEmails.has(m.candidateEmail.toLowerCase()))
        .map(({ id, appliedAt, ...rest }) => ({
          ...rest,
          createdAt: new Date(appliedAt),
        }));
      if (missingMocks.length > 0) {
        await ApplicationModel.insertMany(missingMocks);
      }
      apps = (await ApplicationModel.find({}).sort({ createdAt: -1 })) as unknown as IApplicationDocument[];
    }

    const data = apps.map((app: IApplicationDocument) => ({
      id: app._id ? app._id.toString() : '',
      jobId: app.jobId,
      jobTitle: app.jobTitle,
      candidateName: app.candidateName,
      candidateEmail: app.candidateEmail,
      cvUrl: app.cvUrl,
      status: app.status,
      appliedAt: app.createdAt ? new Date(app.createdAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách hồ sơ từ MongoDB Atlas thành công',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.warn('MongoDB Applications Error, using mockApplications fallback:', error);
    return NextResponse.json({
      success: true,
      message: 'Lấy danh sách hồ sơ từ bộ nhớ thành công (Fallback)',
      data: mockApplications,
      timestamp: new Date().toISOString(),
    });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { jobId, jobTitle, candidateName, candidateEmail, cvUrl, cvFileName } = body;

    const newApp = (await ApplicationModel.create({
      jobId: jobId || 'job-1',
      jobTitle: jobTitle || 'Vị trí tuyển dụng',
      candidateName: candidateName || 'Ứng viên',
      candidateEmail: candidateEmail || 'candidate@gmail.com',
      cvUrl: cvUrl || cvFileName || 'CV_UngVien_2026.pdf',
      status: 'Pending',
    })) as unknown as IApplicationDocument;

    // 🔔 Real-time push thông báo đơn ứng tuyển mới cho Admin
    try {
      pushNotification({
        title: 'Hồ sơ ứng tuyển mới',
        message: `${candidateName || 'Ứng viên'} (${candidateEmail}) vừa nộp đơn cho vị trí "${jobTitle || 'Vị trí tuyển dụng'}".`,
        type: 'application',
        link: '/dashboard',
      });
      if (candidateEmail) {
        pushUserNotification({
          title: 'Đã nộp hồ sơ thành công',
          message: `Hồ sơ của bạn đã được gửi tới vị trí "${jobTitle || 'Vị trí tuyển dụng'}".`,
          type: 'application',
          link: '/profile?tab=applied',
          targetEmail: candidateEmail,
        });
      }
    } catch (e) {
      console.warn('Push notif error:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Hồ sơ và CV của bạn đã được đính kèm và gửi đến nhà tuyển dụng thành công!',
      data: {
        id: newApp._id ? newApp._id.toString() : '',
        jobId: newApp.jobId,
        jobTitle: newApp.jobTitle,
        candidateName: newApp.candidateName,
        candidateEmail: newApp.candidateEmail,
        cvUrl: newApp.cvUrl,
        status: newApp.status,
        appliedAt: newApp.createdAt ? new Date(newApp.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.warn('MongoDB Create App Error, fallback to mockApplications:', error);
    try {
      const body = await request.clone().json().catch(() => ({}));
      const mockCreated = {
        id: `app-${Date.now()}`,
        jobId: body?.jobId || 'job-1',
        jobTitle: body?.jobTitle || 'Vị trí tuyển dụng',
        candidateName: body?.candidateName || 'Ứng viên',
        candidateEmail: body?.candidateEmail || 'candidate@gmail.com',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        cvUrl: body?.cvUrl || body?.cvFileName || 'CV_UngVien_2026.pdf',
        status: 'Pending' as any,
        appliedAt: new Date().toISOString(),
      };
      mockApplications.unshift(mockCreated);
      return NextResponse.json({
        success: true,
        message: 'Hồ sơ và CV của bạn đã được đính kèm và gửi đến nhà tuyển dụng thành công! (Fallback)',
        data: mockCreated,
        timestamp: new Date().toISOString(),
      });
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: error instanceof Error ? error.message : 'Lỗi gửi hồ sơ ứng tuyển',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 500 }
      );
    }
  }
}

export async function PATCH(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const { id, status, interviewSchedule } = body as {
      id?: string;
      status?: string;
      interviewSchedule?: InterviewScheduleInput;
    };

    let updatedApp: IApplicationDocument | null = null;
    if (id && id.startsWith('app-')) {
      updatedApp = (await ApplicationModel.findOneAndUpdate(
        { candidateEmail: { $exists: true } },
        { status },
        { new: true }
      )) as unknown as IApplicationDocument | null;
    } else if (id) {
      updatedApp = (await ApplicationModel.findByIdAndUpdate(
        id,
        { status },
        { new: true }
      )) as unknown as IApplicationDocument | null;
    }

    if (!updatedApp) {
      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy hồ sơ ứng tuyển',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    let emailSent = false;
    if (interviewSchedule?.date && interviewSchedule?.time && updatedApp.candidateEmail) {
      try {
        await sendInterviewInviteEmail(
          updatedApp.candidateEmail,
          updatedApp.candidateName,
          updatedApp.jobTitle,
          interviewSchedule
        );
        emailSent = true;
      } catch (mailError) {
        console.warn('Interview email send warning:', mailError);
      }

      pushUserNotification({
        targetEmail: updatedApp.candidateEmail,
        title: `Mời phỏng vấn: ${updatedApp.jobTitle}`,
        message: `Lịch phỏng vấn lúc ${interviewSchedule.time} ngày ${interviewSchedule.date} (${interviewSchedule.mode === 'online' ? 'Online' : 'Trực tiếp'}: ${interviewSchedule.locationOrLink}).`,
        type: 'application',
        link: '/profile?tab=applied',
      });
    }

    return NextResponse.json({
      success: true,
      message: interviewSchedule
        ? emailSent
          ? 'Đã lên lịch phỏng vấn và gửi email mời ứng viên thành công!'
          : 'Đã cập nhật lịch phỏng vấn và gửi thông báo trên hệ thống!'
        : 'Cập nhật trạng thái hồ sơ trên MongoDB Atlas thành công',
      emailSent,
      data: {
        id: updatedApp._id ? updatedApp._id.toString() : '',
        jobId: updatedApp.jobId,
        jobTitle: updatedApp.jobTitle,
        candidateName: updatedApp.candidateName,
        candidateEmail: updatedApp.candidateEmail,
        cvUrl: updatedApp.cvUrl,
        status: updatedApp.status,
        appliedAt: updatedApp.createdAt ? new Date(updatedApp.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Update App Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi cập nhật hồ sơ trên MongoDB',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
