import React, { useRef, useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { 
  House, 
  Building2, 
  Truck, 
  Wrench, 
  CircleDollarSign, 
  UsersRound, 
  BarChart3, 
  Folder, 
  LogOut, 
  UserCog 
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/AppContext';
import { ActiveNavTab } from '@/shared/types';
import { canManageUsers } from '@/shared/security/permissions';
import { sidebarSpringTransition, PREMIUM_EASING } from '@/shared/animations/motionVariants';
import logoInfra from '@/assets/logoinfra.png';
import { BRAND } from '@/brand';

interface NavItemConfig {
  id: ActiveNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const Sidebar: React.FC = () => {
  const { 
    currentUser,
    logout,
    activeTab, 
    setActiveTab, 
    setSelectedProjectId,
    setSelectedMachineId,
    setSelectedOperatorId,
    isLoginTransitioning
  } = useApp();

  const isAdmin = canManageUsers(currentUser?.role);
  const isUsersActive = activeTab === 'users' || activeTab === 'settings';
  const shouldReduceMotion = useReducedMotion();

  const asideRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const isInitialMount = useRef(true);

  const [indicatorPos, setIndicatorPos] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 52,
    visible: false,
  });

  const handleNavClick = (id: ActiveNavTab) => {
    setActiveTab(id);
    setSelectedProjectId(null);
    setSelectedMachineId(null);
    setSelectedOperatorId(null);
  };

  const navItems: NavItemConfig[] = [
    { id: 'overview', label: 'Visão Geral', icon: House },
    { id: 'projects', label: 'Obras', icon: Building2 },
    { id: 'machines', label: 'Máquinas e Frota', icon: Truck },
    { id: 'maintenance', label: 'Controle de Manutenções', icon: Wrench },
    { id: 'finance', label: 'Financeiro', icon: CircleDollarSign },
    { id: 'team', label: 'Equipe e Operadores', icon: UsersRound },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    { id: 'documents', label: 'Documentos', icon: Folder },
  ];

  // Cálculo de posição do recorte animado compartilhado
  const updateIndicator = useCallback(() => {
    const asideEl = asideRef.current;
    if (!asideEl) return;

    const activeKey = isUsersActive ? 'users' : activeTab;
    const targetEl = itemRefs.current[activeKey];

    if (targetEl) {
      const asideRect = asideEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      setIndicatorPos({
        top: targetRect.top - asideRect.top,
        height: targetRect.height,
        visible: true,
      });
    } else {
      setIndicatorPos(prev => ({ ...prev, visible: false }));
    }
  }, [activeTab, isUsersActive]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator]);

  useEffect(() => {
    if (indicatorPos.visible && isInitialMount.current) {
      const timer = setTimeout(() => {
        isInitialMount.current = false;
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [indicatorPos.visible]);

  return (
    <motion.aside 
      id="main-sidebar"
      ref={asideRef}
      initial={isLoginTransitioning && !shouldReduceMotion ? { opacity: 0, x: -20 } : false}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: PREMIUM_EASING }}
      className="hidden md:flex flex-col justify-between w-[92px] h-[calc(100vh-32px)] my-4 ml-4 sidebar-floating rounded-[30px] py-6 select-none relative z-30 shrink-0"
    >
      {/* 1. Indicador Único Animado Compartilhado (Desliza verticalmente sem deformar curvas) */}
      <motion.div
        initial={false}
        animate={{
          y: indicatorPos.top,
          height: indicatorPos.height,
          opacity: indicatorPos.visible ? 1 : 0,
        }}
        transition={
          shouldReduceMotion || isInitialMount.current
            ? { duration: 0 }
            : sidebarSpringTransition
        }
        className="sidebar-active-cutout absolute left-3 -right-1 rounded-l-[30px] pointer-events-none z-10"
        style={{ top: 0 }}
        aria-hidden="true"
      >
        {/* Curva côncava superior (Fillet suave) */}
        <svg 
          className="absolute -top-6 right-0 w-6 h-6 pointer-events-none" 
          viewBox="0 0 24 24" 
          aria-hidden="true"
        >
          <path d="M24 0 C24 13.255 13.255 24 0 24 H24 V0 Z" />
        </svg>
        
        {/* Curva côncava inferior (Fillet suave) */}
        <svg 
          className="absolute -bottom-6 right-0 w-6 h-6 pointer-events-none" 
          viewBox="0 0 24 24" 
          aria-hidden="true"
        >
          <path d="M0 0 C13.255 0 24 10.745 24 24 V0 H0 Z" />
        </svg>
      </motion.div>

      {/* Top Brand Logo - Oculto durante o voo da transição para evitar qualquer duplicação */}
      <div className="flex flex-col items-center shrink-0 relative z-20">
        <button
          id="brand-logo-desktop"
          onClick={() => handleNavClick('overview')}
          className="w-12 h-12 rounded-2xl overflow-hidden bg-[#000819] flex items-center justify-center hover:scale-105 active:scale-95 transition-all cursor-pointer outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          title={`${BRAND.name} - Início`}
          aria-label={`${BRAND.name} - Início`}
          style={{
            opacity: isLoginTransitioning ? 0 : 1,
            transition: 'opacity 0.15s ease-out',
          }}
        >
          <img 
            src={logoInfra} 
            alt={BRAND.name} 
            className="w-full h-full object-contain"
          />
        </button>
      </div>

      {/* Navigation Items List */}
      <nav className="flex-1 flex flex-col justify-center space-y-1 my-4 relative z-20">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <div 
              key={item.id} 
              ref={(el) => { itemRefs.current[item.id] = el; }}
              className="relative w-full flex items-center justify-center"
            >
              {/* Navigation Button */}
              <button
                id={`sidebar-nav-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                className="w-full h-13 flex items-center justify-center relative z-20 group transition-all cursor-pointer active:scale-95 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-xl"
                aria-label={item.label}
              >
                <Icon 
                  className={`w-6 h-6 transition-all duration-300 ease-out ${
                    isActive 
                      ? 'text-[#000819] stroke-[2.3] scale-110' 
                      : 'text-[#7e878f] group-hover:text-white stroke-[1.8] group-hover:scale-105'
                  }`} 
                />

                {/* Floating Tooltip (Visible on Hover) */}
                <div 
                  className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#101828] text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50"
                  role="tooltip"
                >
                  {item.label}
                  <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-[#101828] rotate-45" />
                </div>
              </button>
            </div>
          );
        })}
      </nav>

      {/* Bottom Section: User Management (Admin Only) & Logout */}
      <div className="flex flex-col items-center shrink-0 w-full pt-2 relative z-20">
        {isAdmin && (
          <div 
            ref={(el) => { itemRefs.current['users'] = el; }}
            className="relative w-full flex items-center justify-center mb-1"
          >
            <button
              id="sidebar-nav-users"
              onClick={() => handleNavClick('users')}
              className="w-full h-13 flex items-center justify-center relative z-20 group transition-all cursor-pointer active:scale-95 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-xl"
              aria-label="Gestão de Usuários"
            >
              <UserCog 
                className={`w-6 h-6 transition-all duration-300 ease-out ${
                  isUsersActive 
                    ? 'text-[#000819] stroke-[2.3] scale-110' 
                    : 'text-[#7e878f] group-hover:text-white stroke-[1.8] group-hover:scale-105'
                }`} 
              />

              {/* Floating Tooltip */}
              <div 
                className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#101828] text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50"
                role="tooltip"
              >
                Gestão de Usuários
                <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-[#101828] rotate-45" />
              </div>
            </button>
          </div>
        )}

        <div className="w-8 h-px bg-white/10 mb-3" />
        
        <button
          id="sidebar-logout-btn"
          onClick={logout}
          className="w-11 h-11 flex items-center justify-center rounded-xl text-[#7e878f] hover:text-rose-400 hover:bg-white/5 active:scale-95 transition-all cursor-pointer relative group outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          title="Sair do sistema"
          aria-label="Sair do sistema"
        >
          <LogOut className="w-5 h-5 stroke-[1.9]" />
          <div 
            className="absolute left-[calc(100%+14px)] px-3 py-1.5 bg-[#101828] text-white text-xs font-semibold rounded-lg shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50"
            role="tooltip"
          >
            Sair do sistema
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-[#101828] rotate-45" />
          </div>
        </button>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
