import React from 'react';

export interface BadgeProps {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => {
  const variantStyles = {
    success: 'bg-green-100 text-green-800 border border-green-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800/80',
    warning: 'bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800/80',
    danger: 'bg-red-100 text-red-800 border border-red-200 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-800/80',
    info: 'bg-blue-100 text-rose-700 border border-blue-200 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-800/80',
    default: 'bg-gray-100 text-gray-800 border border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
