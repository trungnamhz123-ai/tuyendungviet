import React from 'react';

export default function Loading() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto animate-pulse">
      {/* Title Skeleton */}
      <div className="space-y-2">
        <div className="h-6 w-52 bg-slate-300 rounded-md"></div>
        <div className="h-4 w-80 bg-slate-200 rounded-md"></div>
      </div>

      {/* Cards Skeleton Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-gray-200 h-32 flex justify-between items-center dark:bg-slate-900 dark:border-slate-700">
            <div className="space-y-3 flex-1">
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              <div className="h-8 bg-gray-300 rounded w-1/2"></div>
              <div className="h-3 bg-gray-200 rounded w-4/5"></div>
            </div>
            <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
          </div>
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4 dark:bg-slate-900 dark:border-slate-700">
        <div className="h-6 bg-gray-200 rounded w-1/4"></div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-50 rounded-lg w-full dark:bg-slate-950"></div>
          ))}
        </div>
      </div>
    </div>
  );
}
