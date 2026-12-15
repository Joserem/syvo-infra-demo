import React, { useState, useRef, useEffect } from 'react';
import { 
  Search,
  LogOut,
  ArrowLeft,
  UserCog,
  ChevronDown,
  RotateCcw
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '@/context/AppContext';
import { canManageUsers } from '@/shared/security/permissions';
import { PREMIUM_EASING } from '@/shared/animations/motionVariants';
import logoInfra from '@/assets/logoinfra.png';
import { BRAND } from '@/brand';
import { resetDemoDb } from '@/mocks/db';

export const Header: React.FC = () => {
  const { 
    currentUser,
    logout,
    activeTab, 
    selectedProjectId, 
    selectedMachineId, 
    selectedOperatorId,
    projects,
    machines,
    team,
    setActiveTab,
    setSelectedProjectId,
    setSelectedMachineId,
    setSelectedOperatorId,
    setIsSearchModalOpen,
    isLoginTransitioning
  } = useApp();

  const shouldReduceMotion = useReducedMotion();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Breadcrumb resolution for detail views
  const getBreadcrumb = () => {
    if (activeTab === 'projects' && selectedProjectId) {
      const p = projects.find(item => item.id === selectedProjectId);
      return {
        section: 'Obras',
        current: p ? p.name : 'Detalhes da Obra'
      };
    }
    if (activeTab === 'machines' && selectedMachineId) {
      const m = machines.find(item => item.id === selectedMachineId);
      return {
        section: 'Máquinas e Frota',
        current: m ? `${m.name} (${m.code})` : 'Detalhes da Máquina'
      };
    }
    if (activeTab === 'team' && selectedOperatorId) {
      const t = team.find(item => item.id === selectedOperatorId);
      return {
        section: 'Equipe e Operadores',
        current: t ? t.name : 'Perfil do Colaborador'
      };
    }
    return null;
  };

  const breadcrumb = getBreadcrumb();

  return (
    <motion.header 
      id="main-header"
      initial={isLoginTransitioning && !shouldReduceMotion ? { opacity: 0, y: -10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2, ease: PREMIUM_EASING }}
      className="h-16 md:h-18 px-4 sm:px-6 lg:px-8 flex items-center justify-between z-20 shrink-0 gap-4 select-none"
      style={{ backgroundColor: 'var(--system-bg)' }}
    >
      {/* Left: Global Pill Search Bar or Back Button */}
      <div className="flex-1 flex items-center gap-3 min-w-0">
        {/* Mobile Brand Logo: Alvo mobile da transição de login */}
        <div className="md:hidden shrink-0">
          <button
            id="brand-logo-mobile"
            onClick={() => {
              setSelectedProjectId(null);
              setSelectedMachineId(null);
              setSelectedOperatorId(null);
              setActiveTab('overview');
            }}
            className="w-10 h-10 rounded-xl overflow-hidden bg-[#000819] flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
            title={BRAND.name}
            aria-label={BRAND.name}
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

        {breadcrumb ? (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => {
                setSelectedProjectId(null);
                setSelectedMachineId(null);
                setSelectedOperatorId(null);
              }}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-semibold shadow-xs border border-neutral-200/80 active:scale-95 transition-all cursor-pointer"
              aria-label="Voltar"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#354b60]" />
              <span>Voltar</span>
            </button>
            <span className="text-neutral-300">/</span>
            <span className="text-neutral-900 font-bold text-sm truncate max-w-xs">
              {breadcrumb.current}
            </span>
          </div>
        ) : (
          <div 
            id="global-search-trigger"
            onClick={() => setIsSearchModalOpen(true)}
            className="w-full max-w-md lg:max-w-lg xl:max-w-xl bg-white rounded-full border border-neutral-200/80 hover:border-neutral-300 px-4 py-2.5 flex items-center gap-2.5 text-xs md:text-sm text-neutral-400 shadow-xs cursor-pointer transition-all group"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setIsSearchModalOpen(true);
              }
            }}
            aria-label="Buscar obras, máquinas, operadores, documentos..."
          >
            <Search className="w-4 h-4 text-neutral-400 group-hover:text-neutral-600 transition-colors shrink-0" />
            <span className="truncate select-none">
              Buscar obras, máquinas, operadores, documentos...
            </span>
            <kbd className="ml-auto hidden sm:inline-block px-1.5 py-0.5 text-[10px] text-neutral-400 bg-neutral-100 rounded font-mono border border-neutral-200/60">
              ⌘K
            </kbd>
          </div>
        )}
      </div>

      {/* Right: User Profile */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* User Profile Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            id="user-profile-menu-btn"
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2.5 p-1 pr-2 rounded-full hover:bg-white/80 transition-colors cursor-pointer text-left group"
            title="Menu do Usuário"
            aria-label="Perfil do Usuário"
          >
            <div className="w-9 h-9 rounded-full bg-[#111B22] text-white flex items-center justify-center font-bold text-xs tracking-wider shadow-xs shrink-0">
              {currentUser?.initials || 'AA'}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-neutral-900 leading-tight">
                {currentUser?.name || 'Aasds'}
              </span>
              <span className="text-[11px] text-neutral-500 capitalize leading-tight">
                {currentUser?.role || 'Administrador'}
              </span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-700 transition-transform hidden sm:block ${isUserMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isUserMenuOpen && (
            <div 
              id="user-profile-dropdown"
              className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-neutral-200/80 py-2.5 z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="px-4 py-2.5 border-b border-neutral-100">
                <p className="text-xs font-bold text-neutral-900">{currentUser?.name || 'Aasds'}</p>
                <p className="text-[11px] text-neutral-500 truncate">{currentUser?.email || BRAND.email}</p>
                <span className="inline-block mt-1.5 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 tracking-wider">
                  {currentUser?.role || 'Administrador'}
                </span>
              </div>

              {canManageUsers(currentUser?.role) && (
                <div className="py-1">
                  <button
                    id="user-menu-users-btn"
                    onClick={() => {
                      setActiveTab('users');
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors text-left cursor-pointer"
                  >
                    <UserCog className="w-4 h-4 text-neutral-500" />
                    <span>Gestão de Usuários</span>
                  </button>
                </div>
              )}

              <div className="py-1 border-t border-neutral-100">
                <button
                  id="user-menu-reset-demo-btn"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    if (window.confirm('Deseja restaurar todos os dados de exemplo? As alterações feitas nesta sessão serão perdidas.')) {
                      resetDemoDb();
                      window.location.reload();
                    }
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors text-left cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-neutral-500" />
                  <span>Restaurar dados de exemplo</span>
                </button>
              </div>

              <div className="pt-1 border-t border-neutral-100">
                <button
                  id="user-menu-logout-btn"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair do Sistema</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.header>
  );
};

export default Header;
