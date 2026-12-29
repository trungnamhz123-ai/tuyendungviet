import React from 'react';

export default function Loading() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto animate-pulse">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-48 bg-gray-200 rounded-md"></div>
          <div className="h-4 w-72 bg-gray-200 rounded-md"></div>
        </div>
        <div className="h-10 w-32 bg-gray-300 rounded-lg"></div>
      </div>

      {/* Table Skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4 shadow-sm dark:bg-slate-900 dark:border-slate-700">
        <div className="h-10 bg-gray-100 rounded-lg w-full"></div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-50 rounded-lg w-full flex items-center px-4 justify-between gap-4 dark:bg-slate-950">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/6"></div>
              <div className="h-4 bg-gray-200 rounded w-1/6"></div>
              <div className="h-6 bg-gray-200 rounded-full w-20"></div>
              <div className="h-8 bg-gray-200 rounded-lg w-24"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
