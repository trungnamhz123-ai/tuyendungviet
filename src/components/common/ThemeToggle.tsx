'use client';

import React, { useEffect, useState } from 'react';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        setTheme('dark');
        document.documentElement.classList.add('dark');
      } else {
        setTheme('light');
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  if (!mounted) {
    return (
      <div className={`w-9 h-9 rounded-full bg-pink-50 border border-pink-100 animate-pulse ${className}`} />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      type="button"
      id="theme-toggle-btn"
      aria-label="Chuyển đổi giao diện Sáng / Tối"
      title={theme === 'light' ? 'Chuyển sang Giao diện Tối (Dark mode)' : 'Chuyển sang Giao diện Sáng (Light mode)'}
      className={`w-9 h-9 rounded-full bg-pink-50 border border-pink-100 flex items-center justify-center text-pink-400 hover:text-pink-600 hover:bg-pink-100 transition-colors cursor-pointer ${className}`}
    >
      <span className="material-symbols-outlined text-[20px]">
        {theme === 'dark' ? 'dark_mode' : 'light_mode'}
      </span>
      {showLabel && (
        <span className="hidden sm:inline text-xs font-bold ml-1.5 text-pink-600">
          {theme === 'dark' ? 'Giao diện Tối' : 'Giao diện Sáng'}
        </span>
      )}
    </button>
  );
};
