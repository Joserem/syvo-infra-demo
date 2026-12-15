import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { resetDemoDb } from '@/mocks/db';

export const DemoBanner: React.FC = () => {
  const [isResetting, setIsResetting] = useState(false);

  const handleReset = () => {
    if (isResetting) return;
    setIsResetting(true);
    resetDemoDb();
    window.location.reload();
  };

  return (
    <div
      role="status"
      className="w-full shrink-0 bg-stone-900 text-stone-200 border-b border-stone-800 px-3 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-xs z-40"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span className="truncate font-medium tracking-tight">
          Ambiente de demonstração · dados fictícios
        </span>
      </div>
      <button
        type="button"
        onClick={handleReset}
        disabled={isResetting}
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-700 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
      >
        <RotateCcw className={`w-3 h-3 ${isResetting ? 'animate-spin' : ''}`} />
        <span>Restaurar dados</span>
      </button>
    </div>
  );
};

export default DemoBanner;
