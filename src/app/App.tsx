import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AppProvider, useApp } from '@/context/AppContext';
import { AppLayout } from '@/shared/components/layout';
import { OverviewDashboard } from '@/modules/dashboard';
import { FinanceModule } from '@/modules/financial';
import { ProjectsModule } from '@/modules/projects';
import { MachinesModule, MaintenanceModule } from '@/modules/fleet';
import { TeamModule } from '@/modules/team';
import { DocumentsModule } from '@/modules/documents';
import { ReportsModule } from '@/modules/reports';
import { UsersModule } from '@/modules/users';
import { LoginScreen } from '@/modules/auth';
import { PREMIUM_EASING } from '@/shared/animations/motionVariants';

const MainContent: React.FC = () => {
  const { activeTab, isAuthenticated, isLoginTransitioning, isRestoringSession } = useApp();
  const shouldReduceMotion = useReducedMotion();

  if (isRestoringSession) {
    return (
      <div className="min-h-screen w-full bg-stone-50/70 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-stone-200 border-t-[#FD8704] rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // Chave unificada para módulo de usuários e configurações
  const pageKey = activeTab === 'settings' ? 'users' : activeTab;

  const contentTransition = shouldReduceMotion
    ? { duration: 0 }
    : isLoginTransitioning
      ? {
          duration: 0.48,
          delay: 0.32,
          ease: PREMIUM_EASING,
        }
      : {
          duration: 0.32,
          ease: PREMIUM_EASING,
        };

  return (
    <AppLayout>
      <AnimatePresence mode="wait" initial={isLoginTransitioning}>
        <motion.div
          key={pageKey}
          initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={contentTransition}
          className="w-full"
        >
          {activeTab === 'overview' && <OverviewDashboard />}
          {activeTab === 'finance' && <FinanceModule />}
          {activeTab === 'projects' && <ProjectsModule />}
          {activeTab === 'machines' && <MachinesModule />}
          {activeTab === 'maintenance' && <MaintenanceModule />}
          {activeTab === 'team' && <TeamModule />}
          {activeTab === 'documents' && <DocumentsModule />}
          {activeTab === 'reports' && <ReportsModule />}
          {(activeTab === 'settings' || activeTab === 'users') && <UsersModule />}
        </motion.div>
      </AnimatePresence>
    </AppLayout>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;
