import React from 'react';

export interface StatsCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  growth?: string;
  description?: string;
  variant?: 'blue' | 'indigo' | 'green' | 'amber';
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  icon,
  growth,
  description,
  variant = 'blue',
}) => {
  const variantBg = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between dark:bg-slate-900 dark:border-slate-700">
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-slate-400">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900 mt-1 dark:text-white">{value}</h3>
        {growth && (
          <p className="text-xs font-medium text-green-600 flex items-center gap-1 mt-1">
            <span>↑ {growth}</span>
            <span className="text-gray-400 font-normal">so với tháng trước</span>
          </p>
        )}
        {description && <p className="text-xs text-gray-500 mt-1 dark:text-slate-400">{description}</p>}
      </div>
      <div className={`p-3 rounded-xl ${variantBg[variant]}`}>{icon}</div>
    </div>
  );
};
