import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { JobModel, IJobDocument } from '@/lib/db/models/Job';
import { mockJobs, updateMockJob, deleteMockJob } from '@/features/jobs/data/mockJobs';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  try {
    await dbConnect();

    let job: IJobDocument | null = null;
    if (id.startsWith('job-')) {
      const allJobs = await JobModel.find({}).sort({ createdAt: -1 });
      const idx = parseInt(id.replace('job-', ''), 10) - 1;
      job = allJobs[idx] || allJobs[0] || null;
    } else {
      job = await JobModel.findById(id);
    }

    if (!job) {
      // Fallback tìm trong mockJobs
      const localJob = mockJobs.find((j) => j.id === id);
      if (localJob) {
        return NextResponse.json({
          success: true,
          message: 'Lấy chi tiết tin tuyển dụng từ mockJobs thành công',
          data: localJob,
          timestamp: new Date().toISOString(),
        });
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy tin tuyển dụng',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Lấy chi tiết tin tuyển dụng thành công',
      data: {
        id: job._id ? job._id.toString() : id,
        title: job.title,
        location: job.location,
        employmentType: job.employmentType,
        salary: job.salary,
        description: job.description,
        requirements: job.requirements,
        status: job.status,
        applicationsCount: job.applicationsCount,
        createdAt: job.createdAt ? new Date(job.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Get Single Job Error, fallback mockJobs:', error);
    const localJob = mockJobs.find((j) => j.id === id) || mockJobs[0];
    if (localJob) {
      return NextResponse.json({
        success: true,
        message: 'Lấy chi tiết tin tuyển dụng từ mockJobs thành công (Fallback)',
        data: localJob,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi lấy chi tiết tin tuyển dụng',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  let body: any = {};
  try {
    body = await request.json();
  } catch (e) {
    body = {};
  }

  const updateData: Record<string, any> = {};
  if (body.title !== undefined) updateData.title = body.title;
  if (body.location !== undefined) updateData.location = body.location;
  if (body.employmentType !== undefined) updateData.employmentType = body.employmentType;
  if (body.salary !== undefined) updateData.salary = Number(body.salary);
  if (body.description !== undefined) updateData.description = body.description;
  if (body.requirements !== undefined) updateData.requirements = body.requirements;
  if (body.status !== undefined) updateData.status = body.status;

  try {
    await dbConnect();

    let updatedJob: IJobDocument | null = null;
    if (id.startsWith('job-')) {
      updatedJob = await JobModel.findOneAndUpdate(
        { title: { $exists: true } },
        updateData,
        { new: true }
      );
    } else {
      updatedJob = await JobModel.findByIdAndUpdate(id, updateData, { new: true });
    }

    if (!updatedJob) {
      const fallbackUpdated = updateMockJob(id, updateData);
      if (fallbackUpdated) {
        return NextResponse.json({
          success: true,
          message: 'Cập nhật tin tuyển dụng local thành công',
          data: fallbackUpdated,
          timestamp: new Date().toISOString(),
        });
      }

      return NextResponse.json(
        {
          success: false,
          message: 'Không tìm thấy tin tuyển dụng',
          data: null,
          timestamp: new Date().toISOString(),
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Cập nhật tin tuyển dụng trên MongoDB Atlas thành công',
      data: {
        id: updatedJob._id ? updatedJob._id.toString() : id,
        title: updatedJob.title,
        location: updatedJob.location,
        employmentType: updatedJob.employmentType,
        salary: updatedJob.salary,
        description: updatedJob.description,
        requirements: updatedJob.requirements,
        status: updatedJob.status,
        applicationsCount: updatedJob.applicationsCount,
        createdAt: updatedJob.createdAt ? new Date(updatedJob.createdAt).toISOString() : new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Update Job Error, fallback local:', error);
    const fallbackUpdated = updateMockJob(id, updateData);
    if (fallbackUpdated) {
      return NextResponse.json({
        success: true,
        message: 'Cập nhật tin tuyển dụng thành công (Chế độ Fallback Local)',
        data: fallbackUpdated,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi cập nhật tin tuyển dụng',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  try {
    await dbConnect();

    if (id.startsWith('job-')) {
      const idx = parseInt(id.replace('job-', ''), 10) - 1;
      const allJobs = await JobModel.find({}).sort({ createdAt: -1 });
      if (allJobs[idx]) {
        await JobModel.findByIdAndDelete(allJobs[idx]._id);
      }
    } else {
      await JobModel.findByIdAndDelete(id);
    }

    // Đồng thời xóa khỏi mockJobs local
    deleteMockJob(id);

    return NextResponse.json({
      success: true,
      message: 'Gỡ bài tuyển dụng khỏi hệ thống thành công',
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('MongoDB Delete Job Error, fallback local delete:', error);
    deleteMockJob(id);

    return NextResponse.json({
      success: true,
      message: 'Gỡ bài tuyển dụng thành công (Chế độ Fallback Local)',
      timestamp: new Date().toISOString(),
    });
  }
}
