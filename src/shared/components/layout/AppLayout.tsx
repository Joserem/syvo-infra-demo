import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNavigation } from './MobileNavigation';
import { GlobalSearchModal } from './GlobalSearchModal';
import { QuickActionModals } from '../modals/QuickActionModals';
import { LoginDashboardTransition } from '@/modules/auth';
import { DemoBanner } from './DemoBanner';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div
      className="flex flex-col h-screen w-full text-neutral-900 overflow-hidden font-sans antialiased selection:bg-[#FF5100] selection:text-white relative"
      style={{ backgroundColor: 'var(--system-bg)' }}
    >
      <DemoBanner />
      <div className="flex flex-1 min-h-0 w-full overflow-hidden relative">
        {/* Camada Transição Premium Login -> Dashboard (Shared Element Transition) */}
        <LoginDashboardTransition />

        {/* Structural Sidebar (Desktop) */}
        <Sidebar />

        {/* Main App Container */}
        <div 
          className="flex-1 flex flex-col min-w-0 h-full overflow-hidden"
          style={{ backgroundColor: 'var(--system-bg)' }}
        >
          {/* Global Header */}
          <Header />

          {/* Dynamic Main Workspace with fluid responsive width and 24-32px lateral margins */}
          <main 
            className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 md:pb-8 w-full"
            style={{ backgroundColor: 'var(--system-bg)' }}
          >
            {children}
          </main>
        </div>

        {/* Native Mobile App Navigation Bar & Quick Actions */}
        <MobileNavigation />

        {/* Global Quick Action Modals & Search Overlay */}
        <QuickActionModals />
        <GlobalSearchModal />
      </div>
    </div>
  );
};

export default AppLayout;
