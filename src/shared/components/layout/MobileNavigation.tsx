import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Wallet, 
  Building2, 
  Truck, 
  Menu, 
  Plus, 
  X, 
  Wrench, 
  Users, 
  FolderCheck, 
  BarChart3, 
  UserCog, 
  LogOut, 
  Clock, 
  Receipt, 
  DollarSign,
  ChevronRight
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ActiveNavTab } from '@/shared/types';
import { canManageUsers } from '@/shared/security/permissions';

export const MobileNavigation: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    currentUser, 
    logout, 
    openModal,
    setSelectedProjectId,
    setSelectedMachineId,
    setSelectedOperatorId,
    projects,
    machines,
    maintenances
  } = useApp();

  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);

  const activeProjectsCount = projects.filter(p => p.status === 'ativo').length;
  const operatingMachinesCount = machines.filter(m => m.status === 'operando').length;
  const pendingMaintenances = maintenances.filter(m => m.status === 'programada' || m.status === 'em_andamento').length;

  const navigateTo = (tab: ActiveNavTab) => {
    setActiveTab(tab);
    setSelectedProjectId(null);
    setSelectedMachineId(null);
    setSelectedOperatorId(null);
    setIsMoreMenuOpen(false);
    setIsQuickActionsOpen(false);
  };

  const handleActionClick = (modalName: string, modalData?: any) => {
    setIsQuickActionsOpen(false);
    setIsMoreMenuOpen(false);
    openModal(modalName, modalData);
  };

  return (
    <>
      {/* 1. FIXED BOTTOM APP BAR (Native App Feel) */}
      <nav 
        id="mobile-bottom-nav" 
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-neutral-200/90 px-2 py-1 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-xl select-none"
        aria-label="Navegação Mobile"
      >
        <div className="flex items-center justify-around max-w-md mx-auto">
          {/* Tab 1: Visão Geral */}
          <button
            onClick={() => navigateTo('overview')}
            className={`flex flex-col items-center justify-center py-1 px-2 min-w-[56px] rounded-xl transition-all active:scale-95 ${
              activeTab === 'overview'
                ? 'text-orange-600 font-bold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <div className="relative">
              <LayoutDashboard className={`w-5 h-5 transition-transform ${activeTab === 'overview' ? 'scale-110' : ''}`} />
              {activeTab === 'overview' && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-600 rounded-full" />
              )}
            </div>
            <span className="text-[10px] tracking-tight mt-1 leading-tight font-medium">Início</span>
          </button>

          {/* Tab 2: Financeiro */}
          <button
            onClick={() => navigateTo('finance')}
            className={`flex flex-col items-center justify-center py-1 px-2 min-w-[56px] rounded-xl transition-all active:scale-95 ${
              activeTab === 'finance'
                ? 'text-orange-600 font-bold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <div className="relative">
              <Wallet className={`w-5 h-5 transition-transform ${activeTab === 'finance' ? 'scale-110' : ''}`} />
              {activeTab === 'finance' && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-600 rounded-full" />
              )}
            </div>
            <span className="text-[10px] tracking-tight mt-1 leading-tight font-medium">Financeiro</span>
          </button>

          {/* Center Action Button: Quick Actions FAB */}
          <button
            onClick={() => setIsQuickActionsOpen(true)}
            className="flex flex-col items-center justify-center -mt-5 transition-transform active:scale-90"
            aria-label="Ações Rápidas"
          >
            <div className="w-12 h-12 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-lg shadow-orange-600/30 border-2 border-white">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-[9px] text-neutral-600 font-semibold mt-0.5">Novo</span>
          </button>

          {/* Tab 4: Obras / Projetos */}
          <button
            onClick={() => navigateTo('projects')}
            className={`flex flex-col items-center justify-center py-1 px-2 min-w-[56px] rounded-xl transition-all active:scale-95 ${
              activeTab === 'projects'
                ? 'text-orange-600 font-bold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <div className="relative">
              <Building2 className={`w-5 h-5 transition-transform ${activeTab === 'projects' ? 'scale-110' : ''}`} />
              {activeProjectsCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] bg-orange-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center px-0.5">
                  {activeProjectsCount}
                </span>
              )}
              {activeTab === 'projects' && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-600 rounded-full" />
              )}
            </div>
            <span className="text-[10px] tracking-tight mt-1 leading-tight font-medium">Obras</span>
          </button>

          {/* Tab 5: Menu / Mais */}
          <button
            onClick={() => setIsMoreMenuOpen(true)}
            className={`flex flex-col items-center justify-center py-1 px-2 min-w-[56px] rounded-xl transition-all active:scale-95 ${
              isMoreMenuOpen || ['machines', 'maintenance', 'team', 'documents', 'reports', 'settings', 'users'].includes(activeTab)
                ? 'text-orange-600 font-bold'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <div className="relative">
              <Menu className="w-5 h-5" />
              {['machines', 'maintenance', 'team', 'documents', 'reports', 'settings', 'users'].includes(activeTab) && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-orange-600 rounded-full" />
              )}
            </div>
            <span className="text-[10px] tracking-tight mt-1 leading-tight font-medium">Mais</span>
          </button>
        </div>
      </nav>

      {/* 2. QUICK ACTIONS BOTTOM SHEET MODAL */}
      {isQuickActionsOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            className="absolute inset-0"
            onClick={() => setIsQuickActionsOpen(false)}
          />

          <div className="relative z-10 bg-white rounded-t-3xl p-5 pb-8 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-6 duration-200">
            {/* Handle bar */}
            <div className="w-12 h-1.5 bg-neutral-300 rounded-full mx-auto" />

            <div className="flex items-center justify-between pt-1">
              <div>
                <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                  Ação Rápida
                </h3>
                <p className="text-xs text-neutral-500">
                  O que você deseja registrar agora?
                </p>
              </div>
              <button
                onClick={() => setIsQuickActionsOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Action Grid */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => handleActionClick('nova_conta_receber')}
                className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-950 leading-tight">Receita / Medição</p>
                  <p className="text-[10px] text-emerald-700 mt-0.5">Entrada de caixa</p>
                </div>
              </button>

              <button
                onClick={() => handleActionClick('nova_conta_pagar')}
                className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-950 leading-tight">Despesa / Pagar</p>
                  <p className="text-[10px] text-rose-700 mt-0.5">Diesel, peças, frete</p>
                </div>
              </button>

              <button
                onClick={() => handleActionClick('movimentar_maquina')}
                className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-950 leading-tight">Movimentar</p>
                  <p className="text-[10px] text-amber-700 mt-0.5">Transferir máquina</p>
                </div>
              </button>

              <button
                onClick={() => handleActionClick('nova_manutencao')}
                className="p-3.5 rounded-xl bg-orange-50/80 border border-orange-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-orange-950 leading-tight">Manutenção</p>
                  <p className="text-[10px] text-orange-700 mt-0.5">Preventiva ou reparo</p>
                </div>
              </button>

              <button
                onClick={() => handleActionClick('novo_projeto')}
                className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-blue-950 leading-tight">Nova Obra</p>
                  <p className="text-[10px] text-blue-700 mt-0.5">Cadastrar nova obra</p>
                </div>
              </button>

              <button
                onClick={() => handleActionClick('nova_maquina')}
                className="p-3.5 rounded-xl bg-neutral-100 border border-neutral-200 text-left flex items-start gap-3 active:scale-95 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-neutral-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-neutral-900 leading-tight">Nova Máquina</p>
                  <p className="text-[10px] text-neutral-600 mt-0.5">Adicionar à frota</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. "MAIS" MENU DRAWER / BOTTOM SHEET */}
      {isMoreMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            className="absolute inset-0"
            onClick={() => setIsMoreMenuOpen(false)}
          />

          <div className="relative z-10 bg-white rounded-t-3xl p-5 pb-8 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-6 duration-200">
            {/* Handle bar */}
            <div className="w-12 h-1.5 bg-neutral-300 rounded-full mx-auto" />

            {/* Profile Header in Drawer */}
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-sm shadow-md">
                  {currentUser?.initials || 'GB'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-neutral-900 leading-tight">
                    {currentUser?.name || 'Gabriel Barbosa'}
                  </h4>
                  <p className="text-xs text-neutral-500 capitalize leading-tight mt-0.5">
                    {currentUser?.role || 'Administrador'} • GB Locações
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsMoreMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modules List */}
            <div className="space-y-1 pt-1">
              <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider px-2 mb-1.5">
                Módulos do Sistema
              </p>

              <button
                onClick={() => navigateTo('machines')}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                  activeTab === 'machines'
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activeTab === 'machines' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Máquinas e Frota</span>
                    <p className="text-[10px] text-neutral-500">Status, frota e localização</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-full">
                  {operatingMachinesCount}/{machines.length}
                </span>
              </button>

              <button
                onClick={() => navigateTo('maintenance')}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                  activeTab === 'maintenance'
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activeTab === 'maintenance' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <Wrench className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Controle de Manutenções</span>
                    <p className="text-[10px] text-neutral-500">Registro de manutenções e reparos</p>
                  </div>
                </div>
                {pendingMaintenances > 0 && (
                  <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                    {pendingMaintenances} pendentes
                  </span>
                )}
              </button>

              <button
                onClick={() => navigateTo('team')}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                  activeTab === 'team'
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activeTab === 'team' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Equipe e Operadores</span>
                    <p className="text-[10px] text-neutral-500">Operadores designados e CNHs</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>

              <button
                onClick={() => navigateTo('documents')}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                  activeTab === 'documents'
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activeTab === 'documents' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <FolderCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Central de Documentos</span>
                    <p className="text-[10px] text-neutral-500">Contratos, NFs e certificados</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>

              <button
                onClick={() => navigateTo('reports')}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                  activeTab === 'reports'
                    ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                    : 'hover:bg-neutral-50 text-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activeTab === 'reports' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Relatórios & DRE</span>
                    <p className="text-[10px] text-neutral-500">Exportação gerencial e métricas</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>

              {canManageUsers(currentUser?.role) && (
                <button
                  onClick={() => navigateTo('users')}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                    activeTab === 'users' || activeTab === 'settings'
                      ? 'bg-orange-50 text-orange-700 font-bold border border-orange-200'
                      : 'hover:bg-neutral-50 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      activeTab === 'users' || activeTab === 'settings' ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}>
                      <UserCog className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold">Gestão de Usuários</span>
                      <p className="text-[10px] text-neutral-500">Usuários e permissões de acesso</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>
              )}
            </div>

            {/* Logout Action */}
            <div className="pt-2 border-t border-neutral-100">
              <button
                onClick={() => {
                  setIsMoreMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 font-semibold text-xs active:scale-98 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair do Sistema</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
