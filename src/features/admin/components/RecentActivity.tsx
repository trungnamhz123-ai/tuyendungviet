import React from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/common/Table';
import { Badge } from '@/components/common/Badge';

export interface ActivityItem {
  id: string;
  userEmail: string;
  action: string;
  target: string;
  timestamp: string;
}

const mockActivities: ActivityItem[] = [
  {
    id: 'act-1',
    userEmail: 'hr@techcorp.com',
    action: 'Đã đăng tin mới',
    target: 'Senior Frontend Engineer',
    timestamp: '10 phút trước',
  },
  {
    id: 'act-2',
    userEmail: 'nguyenvanan@gmail.com',
    action: 'Đã nộp hồ sơ ứng tuyển',
    target: 'Senior Frontend Engineer',
    timestamp: '25 phút trước',
  },
  {
    id: 'act-3',
    userEmail: 'admin@tuyendung.com',
    action: 'Khóa tài khoản vi phạm',
    target: 'spammer@yahoo.com',
    timestamp: '1 giờ trước',
  },
  {
    id: 'act-4',
    userEmail: 'recruiter2@vintech.com',
    action: 'Cập nhật hồ sơ doanh nghiệp',
    target: 'Tập đoàn VinTech Labs',
    timestamp: '3 giờ trước',
  },
];

export const RecentActivity: React.FC = () => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 dark:bg-slate-900 dark:border-slate-700">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">Hoạt động gần đây</h3>
        <Badge variant="info">Realtime Updates</Badge>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tài khoản</TableHead>
            <TableHead>Hành động</TableHead>
            <TableHead>Mục tiêu</TableHead>
            <TableHead className="text-right">Thời gian</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mockActivities.map((act) => (
            <TableRow key={act.id}>
              <TableCell className="font-medium text-gray-900 dark:text-white">{act.userEmail}</TableCell>
              <TableCell className="text-blue-600 font-medium">{act.action}</TableCell>
              <TableCell>{act.target}</TableCell>
              <TableCell className="text-right text-xs text-gray-500 dark:text-slate-400">{act.timestamp}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
