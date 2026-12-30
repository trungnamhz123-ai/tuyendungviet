import React from 'react';
import { recruiterMenu } from '@/lib/navigation/recruiter.navigation';
import { RecruiterSidebar } from './RecruiterSidebar';
import { RecruiterHeader } from './RecruiterHeader';
import { RecruiterTermsGate } from '@/components/recruiter/RecruiterTermsGate';

export interface RecruiterLayoutProps {
  children: React.ReactNode;
}

export const RecruiterLayout: React.FC<RecruiterLayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 font-sans dark:bg-slate-950 dark:text-white">
      <RecruiterSidebar menuItems={recruiterMenu} />
      <div className="flex-1 flex flex-col min-w-0">
        <RecruiterHeader />
        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
      <RecruiterTermsGate />
    </div>
  );
};
