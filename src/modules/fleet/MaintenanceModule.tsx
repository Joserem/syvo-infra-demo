import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Wrench, 
  CheckCircle2, 
  DollarSign, 
  Clock, 
  Truck, 
  ExternalLink, 
  ArrowRight,
  Play,
  Edit3,
  Ban,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  Info
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { 
  formatDateBR, 
  formatBRL,
  getMaintenanceTypeBadge 
} from '@/shared/utils/formatters';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PREMIUM_EASING, 
  tabIndicatorTransition,
  modalBackdropVariants,
  modalContentVariants
} from '@/shared/animations/motionVariants';
import { 
  maintenancesApi, 
  MaintenanceSummaryDTO, 
  MachineCostSummaryDTO 
} from '@/shared/services/api/maintenancesApi';
import { Maintenance } from '@/shared/types';
import ConcluirManutencaoModal from './components/modals/ConcluirManutencaoModal';
import CancelarManutencaoModal from './components/modals/CancelarManutencaoModal';
import EditarManutencaoModal from './components/modals/EditarManutencaoModal';

export const MaintenanceModule: React.FC = () => {
  const { 
    currentUser,
    maintenances, 
    machines, 
    isLoadingMaintenances,
    refreshMaintenances,
    openModal, 
    setSelectedMachineId, 
    startMaintenance,
    completeMaintenance,
    cancelMaintenance,
    updateMaintenance
  } = useApp();

  // RBAC: Administrador e Gestor alteram; Operacional somente consulta
  const userRole = (currentUser?.role || '').toLowerCase();
  const canManage = userRole === 'administrador' || userRole === 'gestor';

  const [activeView, setActiveView] = useState<'os' | 'custos'>('os');
  const [searchTerm, setSearchTerm] = useState('');
  const [machineFilter, setMachineFilter] = useState<string>('todos');
  const [typeFilter, setTypeFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [periodFilter, setPeriodFilter] = useState<string>('todos');

  // Modais de Ação
  const [concludeTarget, setConcludeTarget] = useState<Maintenance | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Maintenance | null>(null);
  const [editTarget, setEditTarget] = useState<Maintenance | null>(null);
  const [startTarget, setStartTarget] = useState<Maintenance | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Resumo consolidado diretamente da API Go + PostgreSQL respeitando período
  const [apiSummary, setApiSummary] = useState<MaintenanceSummaryDTO | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);

  // Custos por equipamento da API Go + PostgreSQL
  const [apiCosts, setApiCosts] = useState<MachineCostSummaryDTO[] | null>(null);
  const [isLoadingCosts, setIsLoadingCosts] = useState(false);

  // Helper de filtragem local de fallback para período
  const matchPeriod = (dateStr?: string) => {
    if (periodFilter === 'todos' || !dateStr) return true;
    const itemDate = new Date(dateStr);
    const now = new Date();
    if (periodFilter === 'este_mes') {
      return itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();
    } else if (periodFilter === 'ultimos_30') {
      const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 3600 * 24);
      return diffDays >= 0 && diffDays <= 30;
    } else if (periodFilter === 'este_ano') {
      return itemDate.getFullYear() === now.getFullYear();
    }
    return true;
  };

  // Carrega sumário da API ao alterar período ou quando a lista de manutenções mudar
  useEffect(() => {
    let isMounted = true;
    const fetchSummary = async () => {
      try {
        setIsLoadingSummary(true);
        const res = await maintenancesApi.getSummary(periodFilter);
        if (res?.data && isMounted) {
          setApiSummary(res.data);
        }
      } catch (err) {
        console.warn('Erro ao carregar indicadores de manutenção da API:', err);
      } finally {
        if (isMounted) setIsLoadingSummary(false);
      }
    };
    fetchSummary();
    return () => {
      isMounted = false;
    };
  }, [periodFilter, maintenances]);

  // Carrega custos por máquina ao acessar a aba 'custos' ou alterar período
  useEffect(() => {
    if (activeView !== 'custos') return;
    let isMounted = true;
    const fetchCosts = async () => {
      try {
        setIsLoadingCosts(true);
        const res = await maintenancesApi.getCostsByMachine(periodFilter);
        if (res?.data && isMounted) {
          setApiCosts(res.data);
        }
      } catch (err) {
        console.warn('Erro ao carregar custos por máquina da API:', err);
      } finally {
        if (isMounted) setIsLoadingCosts(false);
      }
    };
    fetchCosts();
    return () => {
      isMounted = false;
    };
  }, [activeView, periodFilter, maintenances]);

  // 4 Indicadores Principais (respeitando API real e período selecionado)
  const summary = useMemo(() => {
    const machinesInMaintenance = apiSummary?.machinesInMaintenance ?? machines.filter(m => m.status === 'manutencao').length;
    const ongoingMaintenances = apiSummary?.ongoingMaintenances ?? (apiSummary as any)?.inProgressCount ?? maintenances.filter(m => m.status === 'em_andamento').length;
    const completedMaintenances = apiSummary?.completedMaintenances ?? (apiSummary as any)?.completedCount ?? maintenances.filter(m => m.status === 'concluida').length;
    
    const fallbackPeriodMaintenances = maintenances.filter(m => matchPeriod(m.serviceDate || m.dateScheduled));
    const fallbackCost = fallbackPeriodMaintenances.reduce((sum, m) => sum + (m.totalCost || 0), 0);
    const totalCost = apiSummary?.totalPeriodCost ?? fallbackCost;

    return {
      machinesInMaintenance,
      ongoingMaintenances,
      completedMaintenances,
      totalCost
    };
  }, [machines, maintenances, apiSummary, periodFilter]);

  // Lista Filtrada de Ordens de Serviço
  const filteredMaintenances = useMemo(() => {
    return maintenances.filter(m => {
      if (machineFilter !== 'todos' && m.machineId !== machineFilter) return false;
      if (typeFilter !== 'todos' && m.type !== typeFilter) return false;
      if (statusFilter !== 'todos' && m.status !== statusFilter) return false;
      if (!matchPeriod(m.serviceDate || m.dateScheduled)) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const mach = machines.find(mac => mac.id === m.machineId);
        const machName = m.machineName || mach?.name || '';
        const machCode = m.machineCode || mach?.code || '';
        const osCode = m.code || m.maintenanceCode || '';
        const provider = m.serviceProvider || m.workshopSupplier || m.workshopName || '';
        const tech = m.responsibleTechnician || m.responsibleName || '';
        return (
          osCode.toLowerCase().includes(q) ||
          machName.toLowerCase().includes(q) ||
          machCode.toLowerCase().includes(q) ||
          m.title.toLowerCase().includes(q) ||
          provider.toLowerCase().includes(q) ||
          tech.toLowerCase().includes(q) ||
          (m.notes ? m.notes.toLowerCase().includes(q) : false)
        );
      }
      return true;
    });
  }, [maintenances, machineFilter, typeFilter, statusFilter, periodFilter, searchTerm, machines]);

  // Reset de página ao filtrar
  useEffect(() => {
    setCurrentPage(1);
  }, [machineFilter, typeFilter, statusFilter, periodFilter, searchTerm]);

  // Paginação da tabela de OS
  const totalPages = Math.ceil(filteredMaintenances.length / pageSize) || 1;
  const paginatedMaintenances = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMaintenances.slice(start, start + pageSize);
  }, [filteredMaintenances, currentPage, pageSize]);

  // Custos Consolidados de Manutenção por Equipamento (prioriza endpoint real com fallback em dados locais)
  const consolidatedCosts = useMemo(() => {
    if (apiCosts && apiCosts.length > 0) {
      let list = [...apiCosts];
      if (machineFilter !== 'todos') {
        list = list.filter(m => m.machineId === machineFilter);
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        list = list.filter(m => 
          m.code.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      }

      list.sort((a, b) => b.totalCost - a.totalCost);

      const totalGasto = list.reduce((sum, item) => sum + item.totalCost, 0);
      const totalPecas = list.reduce((sum, item) => sum + item.totalPartsCost, 0);
      const totalMaoObra = list.reduce((sum, item) => sum + item.totalLaborCost, 0);
      const totalPreventivas = list.reduce((sum, item) => sum + item.preventiveCount, 0);
      const totalCorretivas = list.reduce((sum, item) => sum + item.correctiveCount, 0);

      return {
        totalGasto,
        totalPecas,
        totalMaoObra,
        totalPreventivas,
        totalCorretivas,
        list: list.map(item => ({
          machineId: item.machineId,
          code: item.code,
          name: item.name,
          category: item.category,
          preventivas: item.preventiveCount,
          corretivas: item.correctiveCount,
          totalPeças: item.totalPartsCost,
          totalMaoObra: item.totalLaborCost,
          custoTotal: item.totalCost,
          totalOS: item.totalOsCount
        }))
      };
    }

    // Fallback: cálculo local a partir das manutenções carregadas
    const relevantMaintenances = maintenances.filter(m => {
      if (machineFilter !== 'todos' && m.machineId !== machineFilter) return false;
      if (typeFilter !== 'todos' && m.type !== typeFilter) return false;
      if (statusFilter !== 'todos' && m.status !== statusFilter) return false;
      if (!matchPeriod(m.serviceDate || m.dateScheduled)) return false;
      return true;
    });

    const totalGasto = relevantMaintenances.reduce((sum, mt) => sum + (mt.totalCost || 0), 0);
    const totalPecas = relevantMaintenances.reduce((sum, mt) => sum + (mt.partsCost || 0), 0);
    const totalMaoObra = relevantMaintenances.reduce((sum, mt) => sum + (mt.laborCost || 0), 0);
    const totalPreventivas = relevantMaintenances.filter(mt => mt.type === 'preventiva' || (mt as any).type === 'revisao').length;
    const totalCorretivas = relevantMaintenances.filter(mt => mt.type === 'corretiva').length;

    const machinesCostMap: Record<string, {
      machineId: string;
      code: string;
      name: string;
      category: string;
      preventivas: number;
      corretivas: number;
      totalPeças: number;
      totalMaoObra: number;
      custoTotal: number;
      totalOS: number;
    }> = {};

    relevantMaintenances.forEach(mt => {
      const mach = machines.find(m => m.id === mt.machineId);
      const code = mt.machineCode || mach?.code || 'MÁQ';
      const name = mt.machineName || mach?.name || 'Máquina';
      const category = mt.machineType || mach?.category || mach?.type || 'Equipamento';

      if (!machinesCostMap[mt.machineId]) {
        machinesCostMap[mt.machineId] = {
          machineId: mt.machineId,
          code,
          name,
          category,
          preventivas: 0,
          corretivas: 0,
          totalPeças: 0,
          totalMaoObra: 0,
          custoTotal: 0,
          totalOS: 0
        };
      }

      if (mt.type === 'preventiva' || (mt as any).type === 'revisao') {
        machinesCostMap[mt.machineId].preventivas += 1;
      } else {
        machinesCostMap[mt.machineId].corretivas += 1;
      }

      machinesCostMap[mt.machineId].totalPeças += (mt.partsCost || 0);
      machinesCostMap[mt.machineId].totalMaoObra += (mt.laborCost || 0);
      machinesCostMap[mt.machineId].custoTotal += (mt.totalCost || 0);
      machinesCostMap[mt.machineId].totalOS += 1;
    });

    let list = Object.values(machinesCostMap);

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(m => 
        m.code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => b.custoTotal - a.custoTotal);

    return {
      totalGasto,
      totalPecas,
      totalMaoObra,
      totalPreventivas,
      totalCorretivas,
      list
    };
  }, [apiCosts, maintenances, machines, machineFilter, typeFilter, statusFilter, periodFilter, searchTerm]);

  // Execução da Ação Iniciar OS
  const handleConfirmStart = async () => {
    if (!startTarget) return;
    setIsStarting(true);
    setActionError(null);
    try {
      const res = await startMaintenance(startTarget.id);
      if (res && !res.success) {
        setActionError(res.message || 'Erro ao iniciar ordem de serviço.');
        setIsStarting(false);
        return;
      }
      setStartTarget(null);
    } catch (err: any) {
      setActionError(err?.message || 'Erro ao comunicar com o servidor.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div id="maintenance-module-view" className="space-y-6 pb-12 select-none">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.0, ease: PREMIUM_EASING }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-neutral-200/80 shadow-xs"
      >
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Controle de Manutenções</span>
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Gestão integrada de ordens de serviço, manutenções preventivas, corretivas e custos consolidados da frota.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => refreshMaintenances()}
            disabled={isLoadingMaintenances}
            className="p-2.5 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer border border-neutral-200"
            title="Recarregar dados"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingMaintenances ? 'animate-spin text-[#FF5100]' : ''}`} />
          </button>

          {canManage && (
            <button
              onClick={() => openModal('nova_manutencao')}
              className="flex-1 sm:flex-none justify-center px-5 py-2.5 bg-[#FF5100] hover:bg-[#E84900] active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Registrar Manutenção</span>
            </button>
          )}
        </div>
      </motion.div>

      {/* 4 Indicadores KPIs */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05, ease: PREMIUM_EASING }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* Máquinas em manutenção */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Máquinas em Manutenção</p>
            <p className="text-xl sm:text-2xl font-bold text-amber-600 font-mono mt-0.5">
              {summary.machinesInMaintenance}
            </p>
          </div>
        </div>

        {/* Manutenções em andamento */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FF5100] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Em Andamento</p>
            <p className="text-xl sm:text-2xl font-bold text-[#FF5100] font-mono mt-0.5">
              {summary.ongoingMaintenances}
            </p>
          </div>
        </div>

        {/* Manutenções concluídas */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Manutenções Concluídas</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-600 font-mono mt-0.5">
              {summary.completedMaintenances}
            </p>
          </div>
        </div>

        {/* Custos de manutenção no período */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Custos no Período</p>
            <p className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono mt-0.5">
              {formatBRL(summary.totalCost)}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Sub-abas de visualização: Ordens de Serviço vs Custos por Equipamento */}
      <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto text-xs font-semibold relative">
        <button
          onClick={() => setActiveView('os')}
          className={`px-4 py-2.5 rounded-t-lg transition-colors whitespace-nowrap cursor-pointer relative flex items-center gap-2 ${
            activeView === 'os'
              ? 'text-[#FF5100] font-bold bg-orange-50/40'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Ordens de Serviço</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-neutral-100 text-neutral-600">
            {filteredMaintenances.length}
          </span>
          {activeView === 'os' && (
            <motion.div
              layoutId="maintenance-view-indicator"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
              transition={tabIndicatorTransition}
            />
          )}
        </button>

        <button
          onClick={() => setActiveView('custos')}
          className={`px-4 py-2.5 rounded-t-lg transition-colors whitespace-nowrap cursor-pointer relative flex items-center gap-2 ${
            activeView === 'custos'
              ? 'text-[#FF5100] font-bold bg-orange-50/40'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Custos por Equipamento</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-neutral-100 text-neutral-600">
            {consolidatedCosts.list.length} máq.
          </span>
          {activeView === 'custos' && (
            <motion.div
              layoutId="maintenance-view-indicator"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
              transition={tabIndicatorTransition}
            />
          )}
        </button>
      </div>

      {/* Barra de Filtros e Controles */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1, ease: PREMIUM_EASING }}
        className="space-y-6"
      >
        <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={activeView === 'os' ? "Buscar por OS (ex: OS-2026-001), máquina, oficina, técnico ou descrição..." : "Buscar máquina por código, modelo, categoria..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF5100] outline-none transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro Máquina */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Máquina:</span>
              <select
                value={machineFilter}
                onChange={(e) => setMachineFilter(e.target.value)}
                className="bg-transparent font-medium text-neutral-900 outline-none cursor-pointer max-w-[150px] truncate"
              >
                <option value="todos">Todas as Máquinas</option>
                {machines.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.code} - {m.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro Tipo */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Tipo:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-transparent font-medium text-neutral-900 outline-none cursor-pointer"
              >
                <option value="todos">Todos</option>
                <option value="preventiva">Preventiva</option>
                <option value="corretiva">Corretiva</option>
              </select>
            </div>

            {/* Filtro Status (somente na aba OS) */}
            {activeView === 'os' && (
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
                <span className="font-semibold text-neutral-500">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-transparent font-medium text-neutral-900 outline-none cursor-pointer"
                >
                  <option value="todos">Todos</option>
                  <option value="pendente">Pendente</option>
                  <option value="em_andamento">Em Andamento</option>
                  <option value="concluida">Concluída</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
            )}

            {/* Filtro Período */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Período:</span>
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="bg-transparent font-medium text-neutral-900 outline-none cursor-pointer"
              >
                <option value="todos">Todo o Histórico</option>
                <option value="este_mes">Este Mês</option>
                <option value="ultimos_30">Últimos 30 Dias</option>
                <option value="este_ano">Este Ano (2026)</option>
              </select>
            </div>
          </div>
        </div>

        {/* CONTEÚDO DA VISUALIZAÇÃO: OS vs CUSTOS */}
        <AnimatePresence mode="wait">
          {activeView === 'os' ? (
            /* TABELA 1: Ordens de Serviço Detalhadas */
            <motion.div
              key="view-os"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[11px] bg-neutral-50/80">
                      <th className="py-3.5 px-4 sm:px-6">Código OS</th>
                      <th className="py-3.5 px-4">Data</th>
                      <th className="py-3.5 px-4">Máquina</th>
                      <th className="py-3.5 px-4">Tipo</th>
                      <th className="py-3.5 px-4">Descrição do Serviço</th>
                      <th className="py-3.5 px-4">Oficina / Responsável</th>
                      <th className="py-3.5 px-4 text-right">Valor Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {isLoadingMaintenances && maintenances.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-neutral-400">
                          <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto mb-2" />
                          <p className="font-semibold text-xs">Carregando ordens de serviço do servidor...</p>
                        </td>
                      </tr>
                    ) : paginatedMaintenances.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-neutral-400">
                          <Wrench className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p className="font-semibold">Nenhum registro de manutenção encontrado com os filtros selecionados.</p>
                        </td>
                      </tr>
                    ) : (
                      paginatedMaintenances.map((mt) => {
                        const isCompleted = mt.status === 'concluida';
                        const isOngoing = mt.status === 'em_andamento';
                        const isPending = mt.status === 'pendente';
                        const isCancelled = mt.status === 'cancelada';
                        const typeBadge = getMaintenanceTypeBadge(mt.type);
                        const mach = machines.find(m => m.id === mt.machineId);

                        return (
                          <tr key={mt.id} className="hover:bg-neutral-50/80 transition-colors group">
                            {/* Código OS */}
                            <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-neutral-900 whitespace-nowrap">
                              <span className="text-[#FF5100]">
                                {mt.code || mt.maintenanceCode || 'OS-—'}
                              </span>
                              {mt.requiresMachineStop && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-sans font-bold bg-amber-50 text-amber-700 border border-amber-200" title="Exige parada operacional">
                                  Parada
                                </span>
                              )}
                            </td>

                            {/* Data */}
                            <td className="py-3.5 px-4 font-mono text-neutral-700 whitespace-nowrap">
                              {formatDateBR(mt.scheduledDate || mt.serviceDate || mt.dateScheduled)}
                            </td>

                            {/* Máquina */}
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => setSelectedMachineId(mt.machineId)}
                                className="text-left group-hover:text-[#FF5100] transition-colors cursor-pointer"
                              >
                                <span className="font-mono font-bold text-[11px] text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded mr-1.5">
                                  {mt.machineCode || mach?.code || 'MÁQ'}
                                </span>
                                <span className="font-bold text-neutral-900">
                                  {mt.machineName || mach?.name || 'Máquina'}
                                </span>
                              </button>
                            </td>

                            {/* Tipo */}
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${typeBadge.bg}`}>
                                {typeBadge.label}
                              </span>
                            </td>

                            {/* Descrição */}
                            <td className="py-3.5 px-4 max-w-xs">
                              <p className="font-semibold text-neutral-900 truncate">{mt.title}</p>
                              {mt.description && mt.description !== mt.title && (
                                <p className="text-[11px] text-neutral-500 line-clamp-1">{mt.description}</p>
                              )}
                            </td>

                            {/* Oficina ou Responsável */}
                            <td className="py-3.5 px-4 text-neutral-700 whitespace-nowrap">
                              <p className="font-medium text-neutral-900">
                                {mt.workshopName || mt.workshopSupplier || mt.serviceProvider || 'Oficina Própria'}
                              </p>
                              {(mt.responsibleName || mt.responsibleTechnician) && (
                                <p className="text-[11px] text-neutral-400">
                                  {mt.responsibleName || mt.responsibleTechnician}
                                </p>
                              )}
                            </td>

                            {/* Valor */}
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-neutral-900 whitespace-nowrap">
                              {formatBRL(mt.totalCost || 0)}
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              {isCompleted ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Concluída
                                </span>
                              ) : isOngoing ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                  Em Andamento
                                </span>
                              ) : isCancelled ? (
                                <span 
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
                                  title={mt.cancellationReason ? `Motivo: ${mt.cancellationReason}` : 'Ordem de serviço cancelada'}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  Cancelada
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-700 border border-neutral-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
                                  Pendente
                                </span>
                              )}
                            </td>

                            {/* Ações com RBAC */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {!canManage ? (
                                <span className="text-[11px] text-neutral-400 font-medium">Somente leitura</span>
                              ) : (
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Botão Iniciar OS (Pendente -> Em Andamento) */}
                                  {isPending && (
                                    <button
                                      onClick={() => setStartTarget(mt)}
                                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold rounded-lg text-xs transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
                                      title="Iniciar execução da OS"
                                    >
                                      <Play className="w-3 h-3 fill-white" />
                                      <span>Iniciar</span>
                                    </button>
                                  )}

                                  {/* Botão Concluir OS (Em Andamento -> Concluída) */}
                                  {isOngoing && (
                                    <button
                                      onClick={() => setConcludeTarget(mt)}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-lg text-xs transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
                                      title="Concluir ordem de serviço"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Concluir</span>
                                    </button>
                                  )}

                                  {/* Botão Editar OS (Permitido para Pendente e Em Andamento) */}
                                  {(isPending || isOngoing) && (
                                    <button
                                      onClick={() => setEditTarget(mt)}
                                      className="p-1 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                                      title="Editar informações da OS"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* Botão Cancelar OS (Permitido para Pendente e Em Andamento) */}
                                  {(isPending || isOngoing) && (
                                    <button
                                      onClick={() => setCancelTarget(mt)}
                                      className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                      title="Cancelar ordem de serviço"
                                    >
                                      <Ban className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* OS Concluída */}
                                  {isCompleted && (
                                    <span className="text-[11px] text-emerald-600 font-semibold inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Finalizada
                                    </span>
                                  )}

                                  {/* OS Cancelada */}
                                  {isCancelled && (
                                    <span 
                                      className="text-[11px] text-rose-500 font-semibold inline-flex items-center gap-1"
                                      title={mt.cancellationReason}
                                    >
                                      <Ban className="w-3.5 h-3.5" /> Cancelada
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginação e Footer info */}
              <div className="px-6 py-3.5 bg-neutral-50/50 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
                <span>
                  Mostrando <strong>{paginatedMaintenances.length}</strong> de <strong>{filteredMaintenances.length}</strong> ordens de serviço
                  {filteredMaintenances.length !== maintenances.length && ` (total de ${maintenances.length})`}
                </span>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-neutral-700 cursor-pointer inline-flex items-center gap-1"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Anterior</span>
                    </button>
                    <span className="px-3 py-1 font-semibold text-neutral-800">
                      Página {currentPage} de {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-neutral-700 cursor-pointer inline-flex items-center gap-1"
                    >
                      <span>Próxima</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <span>GB Locações • Gestão de Equipamentos</span>
              </div>
            </motion.div>
          ) : (
            /* TABELA 2: Custos Consolidados por Equipamento */
            <motion.div
              key="view-custos"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: PREMIUM_EASING }}
              className="space-y-4"
            >
              {/* Badges de Apoio dos Custos */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <span className="text-xs text-neutral-500 font-medium">Gasto em Peças</span>
                  <p className="text-lg font-bold text-neutral-900 font-mono mt-1">{formatBRL(consolidatedCosts.totalPecas)}</p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">Componentes e filtros</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <span className="text-xs text-neutral-500 font-medium">Mão de Obra e Terceiros</span>
                  <p className="text-lg font-bold text-neutral-900 font-mono mt-1">{formatBRL(consolidatedCosts.totalMaoObra)}</p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">Oficinas e mecânicos</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <span className="text-xs text-neutral-500 font-medium">Ordens no Período</span>
                  <p className="text-lg font-bold text-emerald-700 font-mono mt-1">
                    {consolidatedCosts.totalPreventivas} <span className="text-xs text-neutral-400 font-normal">prev.</span> / {consolidatedCosts.totalCorretivas} <span className="text-xs text-neutral-400 font-normal">corr.</span>
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">Distribuição preventiva vs corretiva</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <span className="text-xs text-neutral-500 font-medium">Custo Total de Manutenções</span>
                  <p className="text-lg font-bold text-rose-700 font-mono mt-1">{formatBRL(consolidatedCosts.totalGasto)}</p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">Consolidado no período selecionado</p>
                </div>
              </div>

              {/* Tabela de Custos Consolidados por Máquina */}
              <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[11px] bg-neutral-50/80">
                        <th className="py-3.5 px-4 sm:px-6">Código</th>
                        <th className="py-3.5 px-4">Equipamento</th>
                        <th className="py-3.5 px-4">Categoria</th>
                        <th className="py-3.5 px-4 text-center">Preventivas</th>
                        <th className="py-3.5 px-4 text-center">Corretivas</th>
                        <th className="py-3.5 px-4 text-right">Gasto em Peças</th>
                        <th className="py-3.5 px-4 text-right">Mão de Obra</th>
                        <th className="py-3.5 px-4 text-right">Custo Total</th>
                        <th className="py-3.5 px-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {isLoadingCosts ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-neutral-400">
                            <div className="w-8 h-8 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto mb-2" />
                            <p className="font-semibold text-xs">Calculando consolidação de custos por máquina...</p>
                          </td>
                        </tr>
                      ) : consolidatedCosts.list.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-neutral-400">
                            <Truck className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            <p className="font-semibold">Nenhum custo de equipamento encontrado para os filtros selecionados.</p>
                          </td>
                        </tr>
                      ) : (
                        consolidatedCosts.list.map((m) => (
                          <tr key={m.machineId} className="hover:bg-neutral-50/80 transition-colors group">
                            <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-neutral-900">
                              {m.code}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-neutral-800">
                              {m.name}
                            </td>
                            <td className="py-3.5 px-4 text-neutral-600">
                              {m.category}
                            </td>
                            <td className="py-3.5 px-4 text-center font-mono font-semibold text-emerald-700">
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                                {m.preventivas}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center font-mono font-semibold text-amber-700">
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100">
                                {m.corretivas}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-neutral-700">
                              {formatBRL(m.totalPeças)}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-neutral-700">
                              {formatBRL(m.totalMaoObra)}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-700">
                              {formatBRL(m.custoTotal)}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setSelectedMachineId(m.machineId)}
                                  className="px-2.5 py-1 text-xs text-neutral-700 hover:text-orange-600 font-semibold rounded bg-neutral-100 hover:bg-neutral-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                                  title="Ver ficha técnica da máquina"
                                >
                                  <span>Ficha</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    setMachineFilter(m.machineId);
                                    setActiveView('os');
                                  }}
                                  className="px-2.5 py-1 text-xs text-orange-700 hover:text-orange-800 font-semibold rounded bg-orange-50 hover:bg-orange-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                                  title="Filtrar ordens de serviço deste ativo"
                                >
                                  <span>Ver OS</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-neutral-200 bg-neutral-50/90 font-bold text-neutral-900">
                        <td className="py-3 px-4 sm:px-6" colSpan={3}>Total Consolidado</td>
                        <td className="py-3 px-4 text-center font-mono text-emerald-700">
                          {consolidatedCosts.totalPreventivas}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-amber-700">
                          {consolidatedCosts.totalCorretivas}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-neutral-800">
                          {formatBRL(consolidatedCosts.totalPecas)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-neutral-800">
                          {formatBRL(consolidatedCosts.totalMaoObra)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-rose-700">
                          {formatBRL(consolidatedCosts.totalGasto)}
                        </td>
                        <td className="py-3 px-4 text-right text-[11px] text-neutral-400 font-normal">
                          {consolidatedCosts.list.length} equipamentos
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="px-6 py-3.5 bg-neutral-50/50 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
                  <span>Valores consolidados a partir dos registros de manutenções cadastrados</span>
                  <span>GB Locações • Gestão de Equipamentos</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* MODAL: Iniciar OS */}
      <AnimatePresence>
        {startTarget && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => !isStarting && setStartTarget(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div 
              variants={modalContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-xl shadow-2xl border-t sm:border border-neutral-200 overflow-hidden my-0 sm:my-8 max-h-[92vh] flex flex-col relative z-10 p-6 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                  <Play className="w-5 h-5 fill-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Iniciar Ordem de Serviço</h3>
                  <p className="text-xs text-neutral-500 font-mono">
                    {startTarget.code || startTarget.maintenanceCode}
                  </p>
                </div>
              </div>

              {actionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {actionError}
                </div>
              )}

              <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 text-xs space-y-1.5">
                <p className="font-bold text-neutral-900">
                  {startTarget.machineCode ? `[${startTarget.machineCode}] ` : ''}
                  {startTarget.machineName || 'Equipamento'}
                </p>
                <p className="text-neutral-700">{startTarget.title}</p>
                {startTarget.requiresMachineStop ? (
                  <p className="text-[11px] text-amber-700 flex items-center gap-1.5 pt-1 border-t border-neutral-200/60">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Esta OS exige parada operacional. O equipamento passará para "Em Manutenção" na frota imediatamente.</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-neutral-500 flex items-center gap-1.5 pt-1 border-t border-neutral-200/60">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>Esta OS não exige parada e não interromperá as operações do equipamento.</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  disabled={isStarting}
                  onClick={() => setStartTarget(null)}
                  className="px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isStarting}
                  onClick={handleConfirmStart}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 disabled:opacity-50 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {isStarting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Iniciando...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Confirmar Início</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Concluir OS */}
      <AnimatePresence>
        {concludeTarget && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setConcludeTarget(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div 
              variants={modalContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-xl shadow-2xl border-t sm:border border-neutral-200 overflow-hidden my-0 sm:my-8 max-h-[92vh] flex flex-col relative z-10"
            >
              <ConcluirManutencaoModal
                maintenance={concludeTarget}
                onClose={() => setConcludeTarget(null)}
                onConfirm={completeMaintenance}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Cancelar OS */}
      <AnimatePresence>
        {cancelTarget && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setCancelTarget(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div 
              variants={modalContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-xl shadow-2xl border-t sm:border border-neutral-200 overflow-hidden my-0 sm:my-8 max-h-[92vh] flex flex-col relative z-10"
            >
              <CancelarManutencaoModal
                maintenance={cancelTarget}
                onClose={() => setCancelTarget(null)}
                onConfirm={cancelMaintenance}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Editar OS */}
      <AnimatePresence>
        {editTarget && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setEditTarget(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div 
              variants={modalContentVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-xl shadow-2xl border-t sm:border border-neutral-200 overflow-hidden my-0 sm:my-8 max-h-[92vh] flex flex-col relative z-10"
            >
              <EditarManutencaoModal
                maintenance={editTarget}
                onClose={() => setEditTarget(null)}
                onConfirm={updateMaintenance}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MaintenanceModule;
