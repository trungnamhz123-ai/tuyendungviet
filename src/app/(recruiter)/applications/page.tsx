'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ApplicationsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/tuyen-dung?tab=applications');
  }, [router]);

  return (
    <div className="p-12 text-center text-xs text-gray-500 font-semibold dark:text-slate-400">
      Đang chuyển hướng đến Danh sách ứng viên...
    </div>
  );
}
