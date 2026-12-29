/**
 * Notification Store — globalThis persistent store cho Next.js dev & production.
 * Đảm bảo state không bị reset qua các API routes hay Hot Reload.
 */

export type NotifType = 'user' | 'application' | 'company' | 'ai' | 'system' | 'contact' | 'job';

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: NotifType;
  time: string;
  isRead: boolean;
  link?: string;
  createdAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __ADMIN_NOTIFICATIONS__: AdminNotification[] | undefined;
  // eslint-disable-next-line no-var
  var __ADMIN_SSE_SUBSCRIBERS__: Set<(n: AdminNotification) => void> | undefined;
}

if (!globalThis.__ADMIN_NOTIFICATIONS__) {
  globalThis.__ADMIN_NOTIFICATIONS__ = [
    {
      id: 'init-1',
      title: 'Hệ thống khởi động',
      message: 'Trang quản trị đã sẵn sàng. Thông báo real-time đang hoạt động.',
      type: 'system',
      time: 'Vừa xong',
      isRead: false,
      link: '/dashboard',
      createdAt: Date.now(),
    },
  ];
}

if (!globalThis.__ADMIN_SSE_SUBSCRIBERS__) {
  globalThis.__ADMIN_SSE_SUBSCRIBERS__ = new Set();
}

const notifications = globalThis.__ADMIN_NOTIFICATIONS__;
const subscribers = globalThis.__ADMIN_SSE_SUBSCRIBERS__;

export function pushNotification(payload: Omit<AdminNotification, 'id' | 'time' | 'isRead' | 'createdAt'>): AdminNotification {
  const now = Date.now();
  const notif: AdminNotification = {
    ...payload,
    id: `notif-${now}-${Math.random().toString(36).slice(2, 7)}`,
    time: 'Vừa xong',
    isRead: false,
    createdAt: now,
  };

  notifications.unshift(notif);
  if (notifications.length > 50) notifications.pop();

  subscribers.forEach((cb) => {
    try { cb(notif); } catch {}
  });

  return notif;
}

export function getNotifications(): AdminNotification[] {
  const now = Date.now();
  return notifications.map((n) => ({
    ...n,
    time: formatRelativeTime(now - n.createdAt),
  }));
}

export function markRead(id: string | 'all'): void {
  if (id === 'all') {
    notifications.forEach((n) => { n.isRead = true; });
  } else {
    const n = notifications.find((x) => x.id === id);
    if (n) n.isRead = true;
  }
}

export function subscribe(cb: (n: AdminNotification) => void): () => void {
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

// ═══════════════════════════════════════════════════════════════════════
// USER / CANDIDATE REAL-TIME NOTIFICATIONS (TÁCH BIỆT HOÀN TOÀN VỚI ADMIN)
// ═══════════════════════════════════════════════════════════════════════

export type UserNotifType = 'job' | 'application' | 'ai' | 'cv' | 'system';

export interface UserNotification {
  id: string;
  title: string;
  message: string;
  type: UserNotifType;
  time: string;
  isRead: boolean;
  link?: string;
  targetEmail?: string;
  createdAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __USER_NOTIFICATIONS__: UserNotification[] | undefined;
  // eslint-disable-next-line no-var
  var __USER_SSE_SUBSCRIBERS__: Set<(n: UserNotification) => void> | undefined;
}

if (!globalThis.__USER_NOTIFICATIONS__) {
  globalThis.__USER_NOTIFICATIONS__ = [
    {
      id: 'user-init-1',
      title: 'Gợi ý việc làm AI đã sẵn sàng',
      message: 'Tải CV lên hoặc dùng trình tạo CV để AI chấm điểm mức độ phù hợp cho từng công việc.',
      type: 'ai',
      time: 'Vừa xong',
      isRead: false,
      link: '/goi-y-ai',
      createdAt: Date.now(),
    },
    {
      id: 'user-init-2',
      title: 'Trình tạo CV Online (AI Template)',
      message: 'Tạo CV chuẩn ATS mẫu Hồng Phấn miễn phí và xuất PDF 1 trang.',
      type: 'cv',
      time: 'Hôm nay',
      isRead: false,
      link: '/tao-cv',
      createdAt: Date.now() - 60_000,
    },
  ];
}

if (!globalThis.__USER_SSE_SUBSCRIBERS__) {
  globalThis.__USER_SSE_SUBSCRIBERS__ = new Set();
}

const userNotifications = globalThis.__USER_NOTIFICATIONS__;
const userSubscribers = globalThis.__USER_SSE_SUBSCRIBERS__;

export function pushUserNotification(
  payload: Omit<UserNotification, 'id' | 'time' | 'isRead' | 'createdAt'>
): UserNotification {
  const now = Date.now();
  const notif: UserNotification = {
    ...payload,
    id: `user-notif-${now}-${Math.random().toString(36).slice(2, 7)}`,
    time: 'Vừa xong',
    isRead: false,
    createdAt: now,
  };

  userNotifications.unshift(notif);
  if (userNotifications.length > 50) userNotifications.pop();

  userSubscribers.forEach((cb) => {
    try { cb(notif); } catch {}
  });

  return notif;
}

export function getUserNotifications(email?: string): UserNotification[] {
  const now = Date.now();
  const normalizedEmail = email?.trim().toLowerCase();
  return userNotifications
    .filter((n) => !n.targetEmail || (normalizedEmail && n.targetEmail.toLowerCase() === normalizedEmail))
    .map((n) => ({
      ...n,
      time: formatRelativeTime(now - n.createdAt),
    }));
}

export function markUserNotificationRead(id: string | 'all', email?: string): void {
  const normalizedEmail = email?.trim().toLowerCase();
  if (id === 'all') {
    userNotifications.forEach((n) => {
      if (!n.targetEmail || (normalizedEmail && n.targetEmail.toLowerCase() === normalizedEmail)) {
        n.isRead = true;
      }
    });
  } else {
    const n = userNotifications.find((x) => x.id === id);
    if (n) n.isRead = true;
  }
}

export function subscribeUserNotifications(cb: (n: UserNotification) => void): () => void {
  userSubscribers.add(cb);
  return () => userSubscribers.delete(cb);
}

function formatRelativeTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 10) return 'Vừa xong';
  if (s < 60) return `${s} giây trước`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.floor(h / 24)} ngày trước`;
}
