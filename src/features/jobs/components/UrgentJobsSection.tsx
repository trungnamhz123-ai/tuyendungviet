'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { JobItem } from '../data/mockJobs';

interface UrgentJobsSectionProps {
  jobs: JobItem[];
  onApply?: (job: JobItem) => void;
}

const CITIES = ['Tất cả', 'TP.HCM', 'Hà Nội', 'Đà Nẵng', 'Bình Dương', 'Hải Phòng', 'Nha Trang', 'Remote'];

export const UrgentJobsSection: React.FC<UrgentJobsSectionProps> = ({ jobs, onApply }) => {
  const [selectedCity, setSelectedCity] = useState('Tất cả');
  const [currentPage, setCurrentPage] = useState(1);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Filter urgent jobs
  const urgentJobs = useMemo(() => {
    let list = jobs.filter((j) => j.isUrgent || j.status === 'Open');
    if (selectedCity !== 'Tất cả') {
      list = list.filter((j) => j.location.toLowerCase().includes(selectedCity.toLowerCase()));
    }
    return list;
  }, [jobs, selectedCity]);

  const itemsPerPage = 6;
  const totalPages = Math.ceil(urgentJobs.length / itemsPerPage) || 1;

  const currentDisplayJobs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return urgentJobs.slice(start, start + itemsPerPage);
  }, [urgentJobs, currentPage]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatSalaryRange = (salary: number) => {
    const m = salary / 1_000_000;
    if (m >= 30) return `${(m - 5).toFixed(0)} - ${m.toFixed(0)} triệu`;
    if (m >= 20) return `${(m - 4).toFixed(0)} - ${m.toFixed(0)} triệu`;
    return `8 - 15 triệu`;
  };

  return (
    <section className="bg-gradient-to-b from-orange-50/40 via-red-50/20 to-transparent dark:from-slate-900/60 dark:to-slate-950 p-6 sm:p-8 rounded-3xl border border-orange-100 dark:border-slate-800 shadow-sm mb-12 transition-all">
      {/* ── HEADER ── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white text-xl shadow-md shadow-red-500/20 animate-pulse">
            🔥
          </div>
          <div>
            <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-600 dark:from-red-400 dark:to-orange-400">
              Việc làm tuyển gấp
            </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Cơ hội việc làm ưu tiên phỏng vấn và nhận việc nhanh chóng
            </p>
          </div>
        </div>

        <Link
          href="/tim-viec?urgent=true"
          className="group flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 transition-colors"
        >
          <span>Xem thêm</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </Link>
      </div>

      {/* ── SUB-FILTER BAR (MATCHING SCREENSHOT) ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
        {/* Left: Location dropdown selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 dark:text-slate-400 hidden sm:inline flex items-center gap-1">
            <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Lọc theo:
          </span>
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 outline-none cursor-pointer hover:bg-gray-100"
          >
            <option value="Tất cả">Địa điểm: Tất cả</option>
            {CITIES.filter((c) => c !== 'Tất cả').map((c) => (
              <option key={c} value={c}>
                Địa điểm: {c}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Location pills with navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          {CITIES.map((c) => {
            const isActive = selectedCity === c;
            return (
              <button
                key={c}
                onClick={() => {
                  setSelectedCity(c);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-rose-500 to-rose-500 text-white shadow-md shadow-indigo-500/20 scale-105'
                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── JOB CARDS GRID ── */}
      {currentDisplayJobs.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800">
          <p className="text-sm font-bold text-gray-600 dark:text-slate-300">Không có việc làm tuyển gấp tại địa điểm này</p>
          <button
            onClick={() => setSelectedCity('Tất cả')}
            className="mt-3 px-4 py-2 bg-red-50 text-red-600 font-bold text-xs rounded-xl hover:bg-red-100"
          >
            Xem tất cả địa điểm
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {currentDisplayJobs.map((j, idx) => {
            const isFav = favorites.has(j.id);
            const daysLeft = 14 + (idx % 20);

            return (
              <div
                key={j.id}
                className="group relative bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Company Logo & Heart bookmark */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 text-white font-black text-lg flex items-center justify-center shadow-md flex-shrink-0">
                      {j.title.charAt(0)}
                    </div>
                    <button
                      onClick={(e) => toggleFavorite(j.id, e)}
                      className={`p-1.5 rounded-full transition-colors ${
                        isFav ? 'text-red-500 bg-red-50' : 'text-gray-300 dark:text-slate-600 hover:text-red-500'
                      }`}
                      title={isFav ? 'Đã lưu việc làm' : 'Lưu việc làm'}
                    >
                      <svg className="w-5 h-5" fill={isFav ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </button>
                  </div>

                  {/* Job Title & Company */}
                  <Link href={`/tim-viec/${j.id}`} className="block">
                    <h3 className="font-bold text-gray-900 dark:text-slate-100 text-sm leading-snug mb-1 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors line-clamp-1">
                      {j.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-gray-400 dark:text-slate-500 mb-3 truncate">
                    Công ty Cổ phần Tuyển dụng Việt Nam
                  </p>

                  {/* Salary & Location */}
                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-pink-600 dark:text-pink-400">
                      <svg className="w-4 h-4 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{formatSalaryRange(j.salary)}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      </svg>
                      <span className="truncate">{j.location}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Badges & Deadline */}
                <div className="pt-3 border-t border-gray-50 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1">
                    {idx % 2 === 0 ? (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-pink-600 dark:bg-blue-950 dark:text-blue-300 font-medium">
                        Không cần CV
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300 font-bold flex items-center gap-0.5">
                        🔥 HOT
                      </span>
                    )}
                  </div>

                  <span className="text-gray-400 dark:text-slate-500 flex items-center gap-1 font-medium">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Còn {daysLeft} ngày
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── PAGINATION (MATCHING SCREENSHOT) ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="w-8 h-8 rounded-full border border-gray-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ‹
          </button>
          <span className="text-xs font-bold text-gray-700 dark:text-slate-300">
            {currentPage} / {totalPages}
          </span>
          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="w-8 h-8 rounded-full border border-gray-200 dark:border-slate-700 flex items-center justify-center text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
};
