import { User, RecruiterProfile, ContactTicket } from '@/types/common';

export interface DashboardStats {
  totalUsers: number;
  totalRecruiters: number;
  totalCandidates: number;
  totalJobs: number;
  openJobs?: number;
  closedJobs?: number;
  totalApplications: number;
  pendingApps?: number;
  approvedApps?: number;
  reviewedApps?: number;
}

export const mockDashboardStats: DashboardStats = {
  totalUsers: 1420,
  totalRecruiters: 185,
  totalCandidates: 1235,
  totalJobs: 450,
  totalApplications: 3890,
};

export const mockUsers: User[] = [
  {
    id: 'usr-1',
    email: 'admin@tuyendung.com',
    role: 'Admin',
    status: 'Active',
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'usr-2',
    email: 'hr@techcorp.com',
    role: 'Recruiter',
    status: 'Active',
    createdAt: '2026-02-15T08:30:00Z',
  },
  {
    id: 'usr-3',
    email: 'candidate1@gmail.com',
    role: 'Candidate',
    status: 'Active',
    createdAt: '2026-03-10T10:15:00Z',
  },
  {
    id: 'usr-4',
    email: 'spammer@yahoo.com',
    role: 'Candidate',
    status: 'Banned',
    createdAt: '2026-04-01T14:20:00Z',
  },
  {
    id: 'usr-5',
    email: 'recruiter2@vintech.com',
    role: 'Recruiter',
    status: 'Inactive',
    createdAt: '2026-05-12T11:45:00Z',
  },
  {
    id: 'usr-6',
    email: 'superadmin@tuyendung.ai',
    role: 'Admin',
    status: 'Active',
    createdAt: '2026-01-05T09:00:00Z',
  },
  {
    id: 'usr-7',
    email: 'lehoangnam.dev@gmail.com',
    role: 'Candidate',
    status: 'Active',
    createdAt: '2026-06-01T14:00:00Z',
  },
  {
    id: 'usr-8',
    email: 'hr.vietnam@fpt.com.vn',
    role: 'Recruiter',
    status: 'Active',
    createdAt: '2026-06-15T16:30:00Z',
  },
  {
    id: 'usr-9',
    email: 'nguyenvana.frontend@gmail.com',
    role: 'Candidate',
    status: 'Active',
    createdAt: '2026-07-02T10:20:00Z',
  },
  {
    id: 'usr-10',
    email: 'recruiter.shopee@shopee.vn',
    role: 'Recruiter',
    status: 'Active',
    createdAt: '2026-07-10T11:00:00Z',
  },
];

export const mockCompanies: RecruiterProfile[] = [
  {
    id: 'comp-1',
    userId: 'usr-2',
    companyName: 'Công ty Cổ phần Công nghệ TechCorp',
    website: 'https://techcorp.example.com',
    logoUrl: 'https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=100&h=100&fit=crop',
    description: 'Tập đoàn công nghệ hàng đầu phát triển giải pháp phần mềm doanh nghiệp.',
  },
  {
    id: 'comp-2',
    userId: 'usr-5',
    companyName: 'Tập đoàn VinTech Labs',
    website: 'https://vintech.example.com',
    logoUrl: 'https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=100&h=100&fit=crop',
    description: 'Trung tâm nghiên cứu và phát triển giải pháp công nghệ thế hệ mới.',
  },
];

export const mockContacts: ContactTicket[] = [
  {
    id: 'ct-1',
    ticketId: 'TDV-981241',
    fullName: 'Nguyễn Văn Minh',
    email: 'minh.nguyen@gmail.com',
    phone: '0912 345 678',
    category: 'candidate_support',
    subject: 'Hỗ trợ tính năng AI Review CV và tối ưu từ khóa ATS',
    message: 'Tôi là lập trình viên Frontend 2 năm kinh nghiệm, muốn hỏi cách sử dụng AI để chấm điểm CV và nhận diện từ khóa kỹ năng phù hợp với vị trí Senior.',
    status: 'pending',
    createdAt: '2026-10-30T09:15:00Z',
  },
  {
    id: 'ct-2',
    ticketId: 'TDV-845210',
    fullName: 'Trần Thị Thu Hà (HR FPT Telecom)',
    email: 'ha.ttt@fpt.com.vn',
    phone: '0988 765 432',
    category: 'recruiter_service',
    subject: 'Tư vấn gói tài khoản Doanh nghiệp VIP và đăng tin tuyển dụng gấp',
    message: 'Công ty chúng tôi đang cần tuyển gấp 15 Kỹ sư AI & Cloud trong tháng 11/2026. Nhờ admin gửi báo giá gói dịch vụ Banner nổi bật và lọc hồ sơ ứng viên trực tiếp.',
    status: 'in_progress',
    adminNote: 'Đã gọi điện tư vấn lúc 10h sáng, đang gửi email đính kèm hợp đồng gói VIP.',
    createdAt: '2026-10-29T14:20:00Z',
    updatedAt: '2026-10-30T10:00:00Z',
  },
  {
    id: 'ct-3',
    ticketId: 'TDV-712953',
    fullName: 'Đặng Quốc Bảo',
    email: 'bao.dang@yahoo.com',
    phone: '0903 112 233',
    category: 'technical_bug',
    subject: 'Gặp sự cố khi tải tệp CV dung lượng lớn trên trình duyệt di động Safari',
    message: 'Khi tôi tải file CV pdf 4.2MB từ iPhone Safari thì màn hình loading kéo dài và báo timeout. Nhờ đội kỹ thuật kiểm tra giúp.',
    status: 'resolved',
    adminNote: 'Đã kiểm tra và tối ưu timeout chunk upload, liên hệ người dùng xác nhận đã nộp thành công.',
    createdAt: '2026-10-28T16:45:00Z',
    updatedAt: '2026-10-29T09:30:00Z',
  },
  {
    id: 'ct-4',
    ticketId: 'TDV-632118',
    fullName: 'Hoàng Mai Phương',
    email: 'phuong.hoang@hcmut.edu.vn',
    phone: '0938 998 877',
    category: 'partnership',
    subject: 'Đề xuất hợp tác tổ chức Ngày hội Việc làm Công nghệ TechJob Fair 2026',
    message: 'Đại diện Ban Hỗ trợ Sinh viên Trường ĐH Bách Khoa, muốn mời Tuyển Dụng Việt làm đơn vị bảo trợ truyền thông và gian hàng giới thiệu việc làm cho tân cử nhân.',
    status: 'pending',
    createdAt: '2026-10-30T11:00:00Z',
  },
  {
    id: 'ct-5',
    ticketId: 'TDV-512049',
    fullName: 'Phạm Đức Huy',
    email: 'huy.pd@fintech.vn',
    phone: '0977 456 123',
    category: 'other',
    subject: 'Góp ý bổ sung bộ lọc mức lương theo USD cho các vị trí tuyển dụng Remote Global',
    message: 'Hệ thống hiện tại lọc mức lương theo VNĐ rất tốt, tuy nhiên nếu có thêm tùy chọn mức lương theo USD cho các vị trí công ty nước ngoài tuyển Remote thì sẽ tiện lợi hơn.',
    status: 'resolved',
    adminNote: 'Đã ghi nhận vào backlog phiên bản v1.2 tiếp theo.',
    createdAt: '2026-10-27T08:10:00Z',
    updatedAt: '2026-10-27T14:00:00Z',
  },
];
