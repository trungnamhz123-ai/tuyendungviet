import { NavigationItem } from '@/types/common';

export const adminMenu: NavigationItem[] = [
  {
    title: 'Thống kê hệ thống',
    href: '/dashboard',
    iconName: 'LayoutDashboard',
    children: [
      { title: 'Tổng quan hệ thống', href: '/dashboard', iconName: 'LayoutDashboard' },
    ],
  },
  {
    title: 'Quản lý người dùng',
    href: '/users',
    iconName: 'UserCheck',
    children: [
      { title: 'Tất cả tài khoản', href: '/users', iconName: 'UserCheck' },
      { title: 'Ứng viên (Candidate)', href: '/users?role=Candidate', iconName: 'Users' },
      { title: 'Nhà tuyển dụng', href: '/users?role=Recruiter', iconName: 'Building' },
      { title: 'Quản trị viên (Admin)', href: '/users?role=Admin', iconName: 'UserCheck' },
    ],
  },
  {
    title: 'Quản lý doanh nghiệp',
    href: '/companies',
    iconName: 'Building',
    children: [
      { title: 'Danh sách doanh nghiệp', href: '/companies', iconName: 'Building' },
    ],
  },
  {
    title: 'Quản lý bài tuyển dụng',
    href: '/admin-jobs',
    iconName: 'Briefcase',
    children: [
      { title: 'Tất cả bài đăng', href: '/admin-jobs', iconName: 'Briefcase' },
    ],
  },
  {
    title: 'Quản lý đơn ứng tuyển',
    href: '/admin-applications',
    iconName: 'Users',
    children: [
      { title: 'Tất cả đơn ứng tuyển', href: '/admin-applications', iconName: 'Users' },
    ],
  },
  {
    title: 'Quản lý Chatbox',
    href: '/admin-chatbox',
    iconName: 'MessageSquare',
    children: [
      { title: 'Hàng đợi hỗ trợ QTV', href: '/admin-chatbox', iconName: 'MessageSquare' },
    ],
  },
  {
    title: 'Quản trị Gói, VIP & AI',
    href: '/admin-governance',
    iconName: 'LayoutDashboard',
    children: [
      { title: 'Trung tâm Quản trị & Retimer', href: '/admin-governance', iconName: 'LayoutDashboard' },
      { title: 'Quản lý Gói dịch vụ', href: '/admin-packages', iconName: 'Briefcase' },
      { title: 'Cấu hình AI & Guardrail', href: '/admin-ai-config', iconName: 'LayoutDashboard' },
      { title: 'Thống kê nạp VIP', href: '/admin-vip-stats', iconName: 'CreditCard' },
      { title: 'Dự báo rủi ro nạp VIP', href: '/admin-vip-risks', iconName: 'CreditCard' },
      { title: 'Quản lý Ví & Hoàn tiền', href: '/admin-wallets', iconName: 'CreditCard' },
      { title: 'Nhật ký Bảo mật', href: '/admin-audit-log', iconName: 'UserCheck' },
    ],
  },
  {
    title: 'Quản lý liên hệ & góp ý',
    href: '/contacts',
    iconName: 'Mail',
    children: [
      { title: 'Tất cả phản hồi', href: '/contacts', iconName: 'Mail' },
      { title: 'Phát thông báo hệ thống', href: '/admin-notifications', iconName: 'MessageSquare' },
    ],
  },
];
