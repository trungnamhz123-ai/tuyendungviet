'use client';

import React, { useEffect, useState } from 'react';
import { authStorage } from '@/core/storage/auth.storage';
import { VipPackagesView } from '@/components/vip/VipPackagesView';

export default function GoiVipPage() {
  const [segment, setSegment] = useState<'recruiter' | 'candidate' | null>(null);

  useEffect(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (params?.get('type') === 'doanh-nghiep') {
      setSegment('recruiter');
      return;
    }

    const cookies = typeof document !== 'undefined' ? document.cookie : '';
    const hasRecCookie = /(?:^|;\s*)(?:recruiter_user_role|user_role)=Recruiter(?:;|$)/.test(cookies);
    const activeRole = typeof window !== 'undefined' ? localStorage.getItem('active_role') : null;
    const cand = authStorage.getUser('candidate');
    const rec = hasRecCookie ? authStorage.getUser('recruiter') : null;

    if (cand || activeRole === 'Candidate') {
      setSegment('candidate');
    } else if (rec && activeRole === 'Recruiter') {
      setSegment('recruiter');
    } else {
      setSegment('candidate');
    }
  }, []);

  if (!segment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF5F7] dark:bg-slate-950">
        <div className="w-8 h-8 rounded-full border-4 border-pink-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return <VipPackagesView lockedSegment={segment} />;
}
