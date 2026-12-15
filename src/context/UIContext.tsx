import React, { createContext, useContext, useState, useEffect } from 'react';
import { ActiveNavTab, PeriodFilter, Role } from '../shared/types';

export interface UIContextType {
  // Navigation & Filters
  activeTab: ActiveNavTab;
  setActiveTab: (tab: ActiveNavTab) => void;
  periodFilter: PeriodFilter;
  setPeriodFilter: (period: PeriodFilter) => void;
  userRole: Role;
  setUserRole: (role: Role) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;

  // Selected Detail Views
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  selectedMachineId: string | null;
  setSelectedMachineId: (id: string | null) => void;
  selectedOperatorId: string | null;
  setSelectedOperatorId: (id: string | null) => void;

  // Global Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isSearchModalOpen: boolean;
  setIsSearchModalOpen: (open: boolean) => void;

  // Active Modals
  activeModal: string | null;
  openModal: (modalName: string, modalData?: any) => void;
  closeModal: () => void;
  modalData: any;

  // Login to Dashboard Transition
  isLoginTransitioning: boolean;
  loginTransitionStartRect: { top: number; left: number; width: number; height: number } | null;
  startLoginTransition: (startRect: { top: number; left: number; width: number; height: number }) => void;
  endLoginTransition: () => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export const UIProvider: React.FC<{ children: React.ReactNode; initialRole?: Role }> = ({
  children,
  initialRole = 'administrador'
}) => {
  // Sincronização de rota com browser (URL hash e botões voltar/avançar)
  const VALID_TABS: ActiveNavTab[] = [
    'overview',
    'projects',
    'machines',
    'maintenance',
    'finance',
    'team',
    'reports',
    'documents',
    'settings',
    'users'
  ];

  const getInitialTabFromLocation = (): ActiveNavTab => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (VALID_TABS.includes(hash as ActiveNavTab)) {
        return hash as ActiveNavTab;
      }
    }
    return 'overview';
  };

  const [activeTab, setActiveTabState] = useState<ActiveNavTab>(getInitialTabFromLocation);

  const setActiveTab = (tab: ActiveNavTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const currentHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (currentHash !== tab) {
        window.history.pushState({ tab }, '', `#/${tab}`);
      }
    }
  };

  // Sincronizar navegação com botões voltar/avançar do navegador
  useEffect(() => {
    const handlePopState = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (VALID_TABS.includes(hash as ActiveNavTab)) {
        setActiveTabState(hash as ActiveNavTab);
      } else if (!hash) {
        setActiveTabState('overview');
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('30dias');
  const [userRole, setUserRole] = useState<Role>(() => {
    try {
      const saved = localStorage.getItem('gb_auth_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.role) return parsed.role;
      }
    } catch {
      // ignore
    }
    return initialRole;
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Selected for drilldown
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);
  const [selectedOperatorId, setSelectedOperatorId] = useState<string | null>(null);

  // Global search & modal state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalData, setModalData] = useState<any>(null);

  const openModal = (modalName: string, data?: any) => {
    setActiveModal(modalName);
    setModalData(data || null);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalData(null);
  };

  // Login -> Dashboard Transition Coordination
  const [isLoginTransitioning, setIsLoginTransitioning] = useState<boolean>(false);
  const [loginTransitionStartRect, setLoginTransitionStartRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const startLoginTransition = React.useCallback((startRect: { top: number; left: number; width: number; height: number }) => {
    setLoginTransitionStartRect(startRect);
    setIsLoginTransitioning(true);
  }, []);

  const endLoginTransition = React.useCallback(() => {
    setIsLoginTransitioning(false);
    setLoginTransitionStartRect(null);
  }, []);

  // Failsafe timeout to prevent any navigation deadlock
  useEffect(() => {
    if (isLoginTransitioning) {
      const timer = setTimeout(() => {
        setIsLoginTransitioning(false);
        setLoginTransitionStartRect(null);
      }, 1400);
      return () => clearTimeout(timer);
    }
  }, [isLoginTransitioning]);

  return (
    <UIContext.Provider
      value={{
        activeTab,
        setActiveTab,
        periodFilter,
        setPeriodFilter,
        userRole,
        setUserRole,
        sidebarCollapsed,
        setSidebarCollapsed,
        selectedProjectId,
        setSelectedProjectId,
        selectedMachineId,
        setSelectedMachineId,
        selectedOperatorId,
        setSelectedOperatorId,
        searchQuery,
        setSearchQuery,
        isSearchModalOpen,
        setIsSearchModalOpen,
        activeModal,
        openModal,
        closeModal,
        modalData,
        isLoginTransitioning,
        loginTransitionStartRect,
        startLoginTransition,
        endLoginTransition
      }}
    >
      {children}
    </UIContext.Provider>
  );
};

export const useUI = (): UIContextType => {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};
