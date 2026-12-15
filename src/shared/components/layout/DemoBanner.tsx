import React, { useEffect, useState } from 'react';

const DEMO_BANNER_STORAGE_KEY = 'syvo_demo_banner';

function getInitialVisibility(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const demoParam = params.get('demo');
    if (demoParam === '1') {
      sessionStorage.setItem(DEMO_BANNER_STORAGE_KEY, '1');
      return true;
    }
    if (demoParam === '0') {
      sessionStorage.setItem(DEMO_BANNER_STORAGE_KEY, '0');
      return false;
    }
    return sessionStorage.getItem(DEMO_BANNER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export const DemoBanner: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(getInitialVisibility);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setVisible((prev) => {
          const next = !prev;
          try {
            sessionStorage.setItem(DEMO_BANNER_STORAGE_KEY, next ? '1' : '0');
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      className="w-full shrink-0 bg-[#000819] text-stone-200 border-b border-[#354b60]/40 px-3 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-xs z-40"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span className="truncate font-medium tracking-tight">
          Ambiente de demonstração · dados fictícios
        </span>
      </div>
    </div>
  );
};

export default DemoBanner;
