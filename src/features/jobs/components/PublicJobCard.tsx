'use client';

import React from 'react';
import Link from 'next/link';
import { JobItem, getRegionByLocation } from '../data/mockJobs';

interface PublicJobCardProps {
  job: JobItem;
  onApply?: (job: JobItem) => void;
  isApplied?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (job: JobItem) => void;
  aiMatchScore?: number;
  aiMatchReason?: string;
}

export const PublicJobCard: React.FC<PublicJobCardProps> = ({
  job,
  onApply,
  isApplied,
  isFavorite,
  onToggleFavorite,
  aiMatchScore,
  aiMatchReason,
}) => {
  const formatSalary = (salary: number) => {
    const m = salary / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)} triệu`;
  };

  const daysAgo = Math.floor(
    (Date.now() - new Date(job.createdAt || Date.now()).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <div className="group bg-white hover:bg-[#fff9fb] dark:bg-slate-900 dark:hover:bg-slate-800/90 p-4 rounded-xl border border-pink-100 hover:border-pink-300 dark:border-slate-800 dark:hover:border-pink-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden">
      <div>
        {/* Top: Avatar & Favorite button */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-rose-950/70 text-pink-600 dark:text-pink-400 font-bold text-base flex items-center justify-center border border-pink-200/50 dark:border-rose-900/60 shrink-0">
            {job.title.charAt(0)}
          </div>

          <div className="flex items-center gap-1.5">
            {job.status === 'Open' && (
              <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Đang tuyển
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFavorite?.(job);
              }}
              title={isFavorite ? 'Bỏ lưu việc làm' : 'Lưu vào mục yêu thích'}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-rose-950/60 shadow-xs'
                  : 'text-pink-300 dark:text-slate-600 hover:text-pink-500 dark:hover:text-pink-400'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">favorite</span>
            </button>
          </div>
        </div>

        {/* AI Match Badge */}
        {aiMatchScore && (
          <div className="mb-2 px-2.5 py-1 rounded-lg bg-pink-50 dark:bg-rose-950/50 border border-pink-200/60 dark:border-rose-900/60 flex items-center justify-between text-[11px]">
            <span className="font-bold text-pink-700 dark:text-pink-300 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
              Khớp {aiMatchScore}%
            </span>
            {aiMatchReason && (
              <span className="text-gray-500 dark:text-slate-400 truncate max-w-[140px]" title={aiMatchReason}>
                {aiMatchReason}
              </span>
            )}
          </div>
        )}

        {/* Title */}
        <h3 className="text-sm font-bold text-gray-800 dark:text-slate-100 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors line-clamp-1">
          <Link href={`/tim-viec/${job.id}`} className="hover:underline">
            {job.title}
          </Link>
        </h3>

        {/* Company */}
        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 line-clamp-1">
          {job.companyName || 'Công ty Cổ phần Tuyển dụng Việt Nam'}
        </p>

        {/* Salary & Location */}
        <div className="mt-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-pink-600 dark:text-pink-400 font-bold">
            <span className="material-symbols-outlined text-[16px]">payments</span>
            <span>{formatSalary(job.salary)}/tháng</span>
          </div>
          <div className="flex items-center gap-1 text-gray-500 dark:text-slate-400">
            <span className="material-symbols-outlined text-[16px] text-pink-400">location_on</span>
            <span>{job.location}</span>
          </div>
        </div>
      </div>

      {/* Footer Info & Action */}
      <div className="mt-3 pt-2.5 border-t border-pink-50 dark:border-slate-800 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {job.isUrgent ? (
            <span className="bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-md font-bold flex items-center gap-0.5 border border-rose-100 dark:border-rose-900/60">
              <span className="material-symbols-outlined text-[12px]">local_fire_department</span>
              HOT
            </span>
          ) : (
            <span className="bg-pink-50 dark:bg-slate-800 text-pink-600 dark:text-pink-400 px-2 py-0.5 rounded-md font-medium border border-pink-100 dark:border-slate-700">
              {job.employmentType}
            </span>
          )}
          <span className="text-gray-400 dark:text-slate-500 flex items-center gap-0.5">
            <span className="material-symbols-outlined text-[13px]">schedule</span>
            {daysAgo <= 0 ? 'Hôm nay' : `${daysAgo} ngày trước`}
          </span>
        </div>

        <div>
          {isApplied ? (
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-900/60">
              Đã ứng tuyển
            </span>
          ) : (
            <button
              onClick={() => onApply?.(job)}
              className="text-[11px] font-semibold text-pink-600 dark:text-pink-400 hover:text-white bg-pink-50 dark:bg-rose-950/50 hover:bg-pink-500 dark:hover:bg-pink-600 px-2.5 py-1 rounded-lg border border-pink-200 dark:border-rose-900/60 transition-colors cursor-pointer"
            >
              Ứng tuyển
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
