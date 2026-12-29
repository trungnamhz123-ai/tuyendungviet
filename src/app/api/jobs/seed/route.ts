import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db/mongodb';
import { JobModel } from '@/lib/db/models/Job';
import { mockJobs } from '@/features/jobs/data/mockJobs';

/**
 * POST /api/jobs/seed
 * Xóa toàn bộ jobs cũ trong MongoDB và insert lại 50 jobs mới từ mockJobs.
 * Chỉ dùng cho mục đích development / demo.
 */
export async function POST() {
  try {
    await dbConnect();

    // Xóa toàn bộ jobs cũ
    const deleteResult = await JobModel.deleteMany({});

    // Insert 50 jobs mới (bỏ field id vì MongoDB tự tạo _id)
    const formattedMock = mockJobs.map(({ id, region, ...rest }) => ({
      ...rest,
    }));
    const insertedJobs = await JobModel.insertMany(formattedMock);

    return NextResponse.json({
      success: true,
      message: `Đã xóa ${deleteResult.deletedCount} jobs cũ và thêm ${insertedJobs.length} jobs mới vào MongoDB Atlas thành công!`,
      data: {
        deleted: deleteResult.deletedCount,
        inserted: insertedJobs.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error('Seed Jobs Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Lỗi seed dữ liệu jobs',
        data: null,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
