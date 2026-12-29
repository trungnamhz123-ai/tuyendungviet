import { APPLICATION_STATUS } from '@/lib/constants/status';

export interface ApplicationItem {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  avatarUrl?: string;
  cvUrl: string;
  status: typeof APPLICATION_STATUS[keyof typeof APPLICATION_STATUS];
  appliedAt: string;
}

export const mockApplications: ApplicationItem[] = [
  {
    id: 'app-1',
    jobId: 'job-1',
    jobTitle: 'Senior Frontend Engineer (React/Next.js)',
    candidateName: 'Nguyễn Văn An',
    candidateEmail: 'nguyenvanan@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    cvUrl: 'https://example.com/cvs/nguyen-van-an.pdf',
    status: APPLICATION_STATUS.PENDING,
    appliedAt: '2026-07-21T09:30:00Z',
  },
  {
    id: 'app-2',
    jobId: 'job-1',
    jobTitle: 'Senior Frontend Engineer (React/Next.js)',
    candidateName: 'Trần Thị Bình',
    candidateEmail: 'tranthibinh@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    cvUrl: 'https://example.com/cvs/tran-thi-binh.pdf',
    status: APPLICATION_STATUS.REVIEWED,
    appliedAt: '2026-07-20T14:15:00Z',
  },
  {
    id: 'app-3',
    jobId: 'job-2',
    jobTitle: 'AI/ML Engineer (NLP & Matching Algorithm)',
    candidateName: 'Lê Hoàng Cường',
    candidateEmail: 'lehoangcuong@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    cvUrl: 'https://example.com/cvs/le-hoang-cuong.pdf',
    status: APPLICATION_STATUS.APPROVED,
    appliedAt: '2026-07-19T11:00:00Z',
  },
  {
    id: 'app-4',
    jobId: 'job-3',
    jobTitle: 'Backend Developer (Node.js/NestJS)',
    candidateName: 'Phạm Minh Đức',
    candidateEmail: 'phamminhduc@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    cvUrl: 'https://example.com/cvs/pham-minh-duc.pdf',
    status: APPLICATION_STATUS.REJECTED,
    appliedAt: '2026-07-18T16:45:00Z',
  },
  {
    id: 'app-5',
    jobId: 'job-5',
    jobTitle: 'DevOps Specialist (AWS & Kubernetes)',
    candidateName: 'Đặng Tuấn Anh',
    candidateEmail: 'dangtuananh@gmail.com',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
    cvUrl: 'https://example.com/cvs/dang-tuan-anh.pdf',
    status: APPLICATION_STATUS.PENDING,
    appliedAt: '2026-07-17T10:20:00Z',
  },
];
