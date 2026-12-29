import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

const envPath = path.resolve(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const uriMatch = envContent.match(/MONGODB_URI=(.+)/);
if (!uriMatch) {
  console.error('MONGODB_URI not found in .env.local');
  process.exit(1);
}
const MONGODB_URI = uriMatch[1].trim();

function daysAgo(n, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 15, 0, 0);
  return d;
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  console.log('Connected to MongoDB:', db.databaseName);

  // Ensure all 8 collections exist
  const existingCols = new Set((await db.listCollections().toArray()).map((c) => c.name));
  const requiredCols = [
    'users',
    'jobs',
    'applications',
    'contacts',
    'viptransactions',
    'chattickets',
    'governanceconfigs',
    'notifications',
  ];
  for (const name of requiredCols) {
    if (!existingCols.has(name)) {
      await db.createCollection(name);
      console.log('Created collection:', name);
    }
  }

  // 1. Seed viptransactions (only if empty or upsert by transactionCode)
  const vipSamples = [
    {
      transactionCode: 'VIP-261101-A1B',
      userEmail: 'hr@techcorp.com',
      userName: 'TechCorp HR',
      role: 'Recruiter',
      packageId: 'VIP_MONTHLY_30D',
      packageName: 'VIP_MONTHLY_30D — VIP - Gói tháng 30 ngày',
      cycleLabel: '30 ngày',
      originalPrice: 5000000,
      deductedFee: 900000,
      finalPrice: 4100000,
      paymentMethod: 'vietqr',
      status: 'COMPLETED',
      note: 'Khấu trừ 100% gói VIP_TRIAL_7D',
      processedBy: 'ADMIN',
      createdAt: daysAgo(6, 9),
      updatedAt: daysAgo(6, 10),
    },
    {
      transactionCode: 'VIP-261102-C2D',
      userEmail: 'hr.nam931@techcorp.vn',
      userName: 'HR Nam TechCorp',
      role: 'Recruiter',
      packageId: 'STD_MONTHLY_30D',
      packageName: 'STD_MONTHLY_30D — Cơ bản - Gói tháng 30 ngày',
      cycleLabel: '30 ngày',
      originalPrice: 1500000,
      deductedFee: 300000,
      finalPrice: 1200000,
      paymentMethod: 'atm',
      status: 'COMPLETED',
      note: 'Nâng cấp từ STD_TRIAL_7D',
      processedBy: 'ADMIN',
      createdAt: daysAgo(5, 14),
      updatedAt: daysAgo(5, 15),
    },
    {
      transactionCode: 'VIP-261103-E3F',
      userEmail: 'trungnamh2123@gmail.com',
      userName: 'Trung Nam Recruiter',
      role: 'Recruiter',
      packageId: 'VIP_TRIAL_7D',
      packageName: 'VIP_TRIAL_7D — VIP - Dùng thử 7 ngày',
      cycleLabel: '7 ngày',
      originalPrice: 900000,
      deductedFee: 0,
      finalPrice: 900000,
      paymentMethod: 'vietqr',
      status: 'COMPLETED',
      note: 'Đã xác thực eKYC/MST',
      processedBy: 'ADMIN',
      createdAt: daysAgo(4, 11),
      updatedAt: daysAgo(4, 12),
    },
    {
      transactionCode: 'VIP-261104-G4H',
      userEmail: 'ungvien.pro@gmail.com',
      userName: 'Nguyễn Minh Tuấn',
      role: 'Candidate',
      packageId: 'CAND_VIP_PRO',
      packageName: 'Ứng viên Pro AI',
      cycleLabel: '1 Tháng',
      originalPrice: 199000,
      deductedFee: 0,
      finalPrice: 199000,
      paymentMethod: 'card',
      status: 'COMPLETED',
      note: 'Thanh toán thẻ Visa',
      processedBy: 'ADMIN',
      createdAt: daysAgo(3, 16),
      updatedAt: daysAgo(3, 16),
    },
    {
      transactionCode: 'VIP-261105-J5K',
      userEmail: 'haclongkil@gmail.com',
      userName: 'Hắc Long HR',
      role: 'Recruiter',
      packageId: 'STD_TRIAL_7D',
      packageName: 'STD_TRIAL_7D — Cơ bản - Dùng thử 7 ngày',
      cycleLabel: '7 ngày',
      originalPrice: 300000,
      deductedFee: 0,
      finalPrice: 300000,
      paymentMethod: 'vietqr',
      status: 'COMPLETED',
      note: 'Gói dùng thử 7 ngày',
      processedBy: 'ADMIN',
      createdAt: daysAgo(2, 10),
      updatedAt: daysAgo(2, 11),
    },
    {
      transactionCode: 'VIP-261106-L6M',
      userEmail: 'hr@techcorp.com',
      userName: 'TechCorp HR',
      role: 'Recruiter',
      packageId: 'VIP_MONTHLY_30D',
      packageName: 'VIP_MONTHLY_30D — VIP - Gói tháng 30 ngày',
      cycleLabel: '30 ngày',
      originalPrice: 5000000,
      deductedFee: 0,
      finalPrice: 5000000,
      paymentMethod: 'vietqr',
      status: 'PENDING',
      note: 'Chờ đối soát sao kê VietQR',
      processedBy: '',
      createdAt: daysAgo(1, 15),
      updatedAt: daysAgo(1, 15),
    },
    {
      transactionCode: 'VIP-261107-N7P',
      userEmail: 'ungvien.ai@gmail.com',
      userName: 'Trần Thảo Vy',
      role: 'Candidate',
      packageId: 'CAND_VIP_YEAR',
      packageName: 'Ứng viên Pro AI (Năm)',
      cycleLabel: '1 Năm (Tiết kiệm 25%)',
      originalPrice: 1791000,
      deductedFee: 0,
      finalPrice: 1791000,
      paymentMethod: 'atm',
      status: 'PENDING',
      note: 'Đang chờ duyệt',
      processedBy: '',
      createdAt: daysAgo(0, 9),
      updatedAt: daysAgo(0, 9),
    },
    {
      transactionCode: 'VIP-261108-Q8R',
      userEmail: 'demo.failed@company.vn',
      userName: 'Demo Corp',
      role: 'Recruiter',
      packageId: 'VIP_TRIAL_7D',
      packageName: 'VIP_TRIAL_7D — VIP - Dùng thử 7 ngày',
      cycleLabel: '7 ngày',
      originalPrice: 900000,
      deductedFee: 0,
      finalPrice: 900000,
      paymentMethod: 'card',
      status: 'REJECTED',
      note: 'Giao dịch thẻ chưa hoàn tất xác thực 3DS',
      processedBy: 'ADMIN',
      createdAt: daysAgo(2, 17),
      updatedAt: daysAgo(2, 18),
    },
  ];

  const vipCol = db.collection('viptransactions');
  for (const item of vipSamples) {
    await vipCol.updateOne(
      { transactionCode: item.transactionCode },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  // 2. Seed contacts sample data (upsert by email + subject)
  const contactCol = db.collection('contacts');
  const contactSamples = [
    {
      ticketId: 'CT-261101',
      name: 'Phạm Hoàng Long',
      email: 'long.pham@fintech.vn',
      phone: '0908123456',
      role: 'Recruiter',
      subject: 'Hỗ trợ xác thực eKYC và nâng cấp gói VIP Tháng',
      message: 'Công ty mình đã tải GPKD lên hệ thống, nhờ QTV hỗ trợ duyệt sớm để kích hoạt VIP_MONTHLY_30D.',
      status: 'Pending',
      createdAt: daysAgo(1, 10),
      updatedAt: daysAgo(1, 10),
    },
    {
      ticketId: 'CT-261102',
      name: 'Lê Thị Thu Hà',
      email: 'thuha.dev@gmail.com',
      phone: '0912345678',
      role: 'Candidate',
      subject: 'Góp ý tính năng Gợi Ý Việc Làm AI',
      message: 'Tính năng chấm điểm CV rất hữu ích, mong hệ thống bổ sung thêm lọc theo mức lương mong muốn.',
      status: 'Resolved',
      createdAt: daysAgo(3, 14),
      updatedAt: daysAgo(2, 9),
    },
    {
      ticketId: 'CT-261103',
      name: 'Vũ Quốc Bảo',
      email: 'bao.vu@cloudcorp.vn',
      phone: '0987654321',
      role: 'Recruiter',
      subject: 'Xuất hóa đơn VAT điện tử cho gói Cơ bản 30 ngày',
      message: 'Nhờ bộ phận kế toán gửi hóa đơn VAT theo MST 0312456789 giúp công ty chúng tôi.',
      status: 'Pending',
      createdAt: daysAgo(0, 11),
      updatedAt: daysAgo(0, 11),
    },
  ];
  for (const c of contactSamples) {
    await contactCol.updateOne(
      { ticketId: c.ticketId },
      { $setOnInsert: c },
      { upsert: true }
    );
  }

  // 3. Seed chattickets sample data
  const chatCol = db.collection('chattickets');
  const chatSamples = [
    {
      ticketId: 'TKT-901201',
      userId: 'hr@techcorp.com',
      userName: 'TechCorp HR',
      userEmail: 'hr@techcorp.com',
      role: 'RECRUITER',
      status: 'PENDING_ADMIN',
      priority: 'HIGH',
      aiSummary: 'Nhà tuyển dụng cần QTV kiểm tra hồ sơ eKYC và đối soát nâng cấp gói VIP Tháng.',
      messages: [
        {
          id: 'm-seed-1',
          sender: 'user',
          content: 'Tôi muốn gặp Quản trị viên hỗ trợ kiểm tra hồ sơ eKYC và đối soát gói VIP.',
          createdAt: daysAgo(0, 8).getTime(),
        },
        {
          id: 'm-seed-2',
          sender: 'ai',
          content: 'Đã kết nối phiên hỗ trợ tới Quản trị viên (Mã: TKT-901201).',
          createdAt: daysAgo(0, 8).getTime() + 1000,
        },
      ],
      targetAdminModule: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT',
      createdAt: daysAgo(0, 8),
      updatedAt: daysAgo(0, 8),
    },
    {
      ticketId: 'TKT-901202',
      userId: 'ungvien.pro@gmail.com',
      userName: 'Nguyễn Minh Tuấn',
      userEmail: 'ungvien.pro@gmail.com',
      role: 'CANDIDATE',
      status: 'CLOSED',
      priority: 'NORMAL',
      aiSummary: 'Ứng viên hỏi về cách tải CV PDF chuẩn ATS lên hệ thống.',
      messages: [
        {
          id: 'm-seed-3',
          sender: 'user',
          content: 'Làm sao để xuất CV 1 trang chuẩn ATS?',
          createdAt: daysAgo(2, 13).getTime(),
        },
        {
          id: 'm-seed-4',
          sender: 'admin',
          content: 'Bạn vào mục Tạo CV Online (AI) và bấm Xuất PDF để tải bản chuẩn ATS nhé.',
          createdAt: daysAgo(2, 13).getTime() + 60000,
        },
      ],
      targetAdminModule: 'ADMIN_PORTAL > CHATBOX_MANAGEMENT',
      createdAt: daysAgo(2, 13),
      updatedAt: daysAgo(2, 14),
    },
  ];
  for (const t of chatSamples) {
    await chatCol.updateOne(
      { ticketId: t.ticketId },
      { $setOnInsert: t },
      { upsert: true }
    );
  }

  // 4. Seed governanceconfigs
  const govCol = db.collection('governanceconfigs');
  await govCol.updateOne(
    { configKey: 'AI_GOVERNANCE_MAIN' },
    {
      $setOnInsert: {
        configKey: 'AI_GOVERNANCE_MAIN',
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
        updatedBy: 'SYSTEM_DEFAULT',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  // 5. Seed notifications
  const notifCol = db.collection('notifications');
  const notifSamples = [
    {
      notificationId: 'NOTIF-SEED-1',
      title: 'Giao dịch nạp VIP chờ đối soát (VIP-261106-L6M)',
      message: 'hr@techcorp.com đăng ký VIP_MONTHLY_30D — 5.000.000 VNĐ',
      type: 'system',
      isRead: false,
      link: '/admin-vip-stats',
      targetEmail: '',
      createdAt: daysAgo(1, 15),
      updatedAt: daysAgo(1, 15),
    },
    {
      notificationId: 'NOTIF-SEED-2',
      title: 'Yêu cầu hỗ trợ Chatbox mới (TKT-901201)',
      message: 'TechCorp HR yêu cầu kiểm tra eKYC và đối soát gói VIP',
      type: 'contact',
      isRead: false,
      link: '/admin-chatbox',
      targetEmail: '',
      createdAt: daysAgo(0, 8),
      updatedAt: daysAgo(0, 8),
    },
  ];
  for (const n of notifSamples) {
    await notifCol.updateOne(
      { notificationId: n.notificationId },
      { $setOnInsert: n },
      { upsert: true }
    );
  }

  // Print final collection counts
  console.log('--- FINAL COLLECTION COUNTS ---');
  for (const name of requiredCols) {
    const cnt = await db.collection(name).countDocuments();
    console.log(`${name}: ${cnt}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
