'use client';

import React, { useState } from 'react';
import { recruiterMenu } from '@/lib/navigation/recruiter.navigation';
import { RecruiterSidebar } from './RecruiterSidebar';
import { RecruiterHeader } from './RecruiterHeader';
import { RecruiterTermsGate } from '@/components/recruiter/RecruiterTermsGate';

export interface RecruiterLayoutProps {
  children: React.ReactNode;
}

export const RecruiterLayout: React.FC<RecruiterLayoutProps> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 font-sans dark:bg-slate-950 dark:text-white overflow-x-hidden">
      <RecruiterSidebar
        menuItems={recruiterMenu}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <RecruiterHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">{children}</main>
      </div>
      <RecruiterTermsGate />
    </div>
  );
};
