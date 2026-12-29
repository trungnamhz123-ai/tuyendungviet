'use client';

import React, { useEffect, useState } from 'react';

export function GestureController() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Click ripple effect across the application
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Find closest interactive element or allow on general canvas
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest('button, a, input, select, textarea, .shine-card, .hover-lift, [role="button"]');
      if (!interactive) return;

      const rect = interactive.getBoundingClientRect();
      const diameter = Math.max(rect.width, rect.height) * 0.8;
      const x = e.clientX - rect.left - diameter / 2;
      const y = e.clientY - rect.top - diameter / 2;

      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.width = `${diameter}px`;
      ripple.style.height = `${diameter}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      // Set position relative on element if static
      const prevPosition = window.getComputedStyle(interactive).position;
      if (prevPosition === 'static') {
        (interactive as HTMLElement).style.position = 'relative';
      }
      (interactive as HTMLElement).style.overflow = 'hidden';

      interactive.appendChild(ripple);

      setTimeout(() => {
        ripple.remove();
      }, 650);
    };

    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  // Track scroll progress for back to top button
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        const currentProgress = (window.scrollY / totalScroll) * 100;
        setScrollProgress(Math.min(100, Math.max(0, currentProgress)));
      }
      setShowScrollTop(window.scrollY > 320);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Floating Back to Top Button with Circular Progress */}
      <div
        className={`fixed bottom-6 right-6 z-40 transition-all duration-300 transform ${
          showScrollTop
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-8 scale-75 pointer-events-none'
        }`}
      >
        <button
          onClick={scrollToTop}
          title="Cuộn lên đầu trang"
          aria-label="Cuộn lên đầu trang"
          className="relative group p-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl hover:shadow-2xl border border-gray-200/80 dark:border-slate-700/80 text-pink-600 dark:text-pink-400 hover:text-white hover:bg-pink-500 dark:hover:bg-pink-500 transition-all duration-200 hover:-translate-y-1 active:scale-90 flex items-center justify-center tap-press"
        >
          {/* Circular progress SVG */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              r="20"
              className="text-gray-200 dark:text-slate-800"
              strokeWidth="2.5"
              stroke="currentColor"
              fill="transparent"
            />
            <circle
              cx="24"
              cy="24"
              r="20"
              className="text-pink-600 dark:text-pink-400 group-hover:text-white transition-all duration-150"
              strokeWidth="2.5"
              strokeDasharray={125.66}
              strokeDashoffset={125.66 - (scrollProgress / 100) * 125.66}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
            />
          </svg>

          {/* Up arrow icon */}
          <svg
            className="w-5 h-5 relative z-10 transition-transform duration-200 group-hover:-translate-y-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      </div>
    </>
  );
}
