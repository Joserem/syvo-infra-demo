import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  Truck, 
  Wrench, 
  TrendingUp, 
  TrendingDown, 
  HardHat, 
  Plus, 
  ChevronRight, 
  Bell, 
  Wallet,
  Receipt,
  FileText,
  Calendar,
  AlertCircle,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  Bar, 
  Line, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';
import { motion } from 'motion/react';
import { useApp } from '@/context/AppContext';
import { formatBRL, formatDateBR } from '@/shared/utils/formatters';
import {
  FortalezaDateParts,
  getFortalezaDateParts,
  getPreviousMonthParts,
  formatMonthYearBR,
  buildHistoricalCompetences,
  resolveDashboardPeriodMeta,
  reconcilePeriodOnMonthRollover,
  computeLocalDashboardFinancials
} from '@/shared/utils/calendar';
import { PREMIUM_EASING } from '@/shared/animations/motionVariants';
import dashboardApi, { DashboardOverviewResponseDTO } from '@/shared/services/api/dashboardApi';

export const OverviewDashboard: React.FC = () => {
  const { 
    currentUser,
    financialEntries, 
    machines, 
    projects, 
    maintenances,
    setActiveTab,
    openModal,
    refreshFinancial,
    refreshMachines,
    refreshProjects,
    refreshMaintenances
  } = useApp();

  const [calendarRef, setCalendarRef] = useState<FortalezaDateParts>(() => getFortalezaDateParts());
  const calendarRefTracker = React.useRef<FortalezaDateParts>(calendarRef);

  const [periodFilter, setPeriodFilter] = useState<string>('este_mes');
  const periodFilterRef = React.useRef<string>(periodFilter);
  periodFilterRef.current = periodFilter;

  const [overviewData, setOverviewData] = useState<DashboardOverviewResponseDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const feedbackTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = React.useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    setFeedback({ message, type });
    feedbackTimeoutRef.current = setTimeout(() => {
      setFeedback(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    };
  }, []);

  // Verifica o calendário vigente em America/Fortaleza e reconcilia mudança de mês sem reload de página
  const syncCalendarReference = React.useCallback((): {
    changedMonth: boolean;
    effectiveFilter: string;
    latestCalendar: FortalezaDateParts;
  } => {
    const latest = getFortalezaDateParts();
    const prev = calendarRefTracker.current;
    const { nextFilter, changedMonth } = reconcilePeriodOnMonthRollover(
      periodFilterRef.current,
      prev,
      latest
    );
    const changedDay = changedMonth || prev.day !== latest.day;

    if (changedDay) {
      calendarRefTracker.current = latest;
      setCalendarRef(latest);
    }

    if (changedMonth && nextFilter !== periodFilterRef.current) {
      periodFilterRef.current = nextFilter;
      setPeriodFilter(nextFilter);
    }

    return {
      changedMonth,
      effectiveFilter: nextFilter,
      latestCalendar: latest
    };
  }, []);

  // Monitora retorno à aba (visibilitychange / focus) e verificação passiva de virada de mês
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      const { changedMonth, latestCalendar, effectiveFilter } = syncCalendarReference();
      if (changedMonth) {
        const meta = resolveDashboardPeriodMeta(effectiveFilter, latestCalendar);
        refreshFinancial?.(meta.targetYear, meta.targetMonth);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Verificação passiva leve em memória a cada 60s (sem requisições de rede se o mês não mudou)
    const passiveCheckId = setInterval(() => {
      syncCalendarReference();
    }, 60_000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      clearInterval(passiveCheckId);
    };
  }, [syncCalendarReference, refreshFinancial]);

  // Metadados do período ativo e opções dinâmicas do seletor baseadas em America/Fortaleza
  const prevMonthRef = useMemo(
    () => getPreviousMonthParts(calendarRef.year, calendarRef.month),
    [calendarRef.year, calendarRef.month]
  );

  const activePeriodMeta = useMemo(
    () => resolveDashboardPeriodMeta(periodFilter, calendarRef),
    [periodFilter, calendarRef]
  );

  const historicalMonthOptions = useMemo(() => {
    const entryCompetences: string[] = [];
    for (const f of financialEntries) {
      const dateStr = (f.paymentDate || f.competencyDate || f.dueDate || '').split('T')[0];
      if (dateStr.length >= 7) {
        entryCompetences.push(dateStr.slice(0, 7));
      }
    }
    return buildHistoricalCompetences(calendarRef, entryCompetences, 12);
  }, [calendarRef, financialEntries]);

  // Atualização manual sob demanda (exclusivo para o botão de refresh mobile)
  const handleManualRefresh = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      const { effectiveFilter, latestCalendar } = syncCalendarReference();
      const meta = resolveDashboardPeriodMeta(effectiveFilter, latestCalendar);

      // Reconsulta os dados reais do Dashboard por meio dos endpoints e sincroniza dados compartilhados
      const [overviewRes] = await Promise.all([
        dashboardApi.getOverview(effectiveFilter),
        Promise.allSettled([
          refreshFinancial?.(meta.targetYear, meta.targetMonth),
          refreshMachines?.(),
          refreshProjects?.(),
          refreshMaintenances?.(),
        ])
      ]);

      if (overviewRes?.data) {
        setOverviewData(overviewRes.data);
      }
      showFeedback('Dados atualizados', 'success');
    } catch (err) {
      console.error('Falha ao atualizar dados do dashboard:', err);
      // Preserva os últimos dados válidos intactos
      showFeedback('Não foi possível atualizar os dados', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Perfil de acesso: administradores e gestores visualizam dados financeiros
  const canViewFinancial = useMemo(() => {
    return currentUser?.role === 'administrador' || currentUser?.role === 'gestor';
  }, [currentUser?.role]);

  // Carrega os dados reais do backend via GET /api/v1/dashboard/overview
  useEffect(() => {
    let isMounted = true;
    async function loadDashboardOverview() {
      setIsLoading(true);
      try {
        const res = await dashboardApi.getOverview(periodFilter);
        if (res.data && isMounted) {
          setOverviewData(res.data);
        }
      } catch (err) {
        console.error('Falha ao obter dados do dashboard overview:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadDashboardOverview();
    return () => { isMounted = false; };
  }, [periodFilter, calendarRef.competence, financialEntries, machines, projects, maintenances]);

  // Garante que overviewData corresponde exatamente ao período selecionado e mês vigente
  const matchingOverviewData = useMemo(() => {
    if (!overviewData) return null;
    if (overviewData.period !== periodFilter) return null;
    if (
      periodFilter === 'este_mes' &&
      overviewData.referenceMonth &&
      overviewData.referenceMonth !== calendarRef.competence
    ) {
      return null;
    }
    return overviewData;
  }, [overviewData, periodFilter, calendarRef.competence]);

  // Cálculo local de apoio sincronizado com o mesmo filtro de período
  const localFinancialFallback = useMemo(
    () => computeLocalDashboardFinancials(financialEntries, periodFilter, calendarRef),
    [financialEntries, periodFilter, calendarRef]
  );

  // Primeiro nome para saudação personalizada
  const userFirstName = useMemo(() => {
    if (!currentUser?.name) return 'Gestor';
    return currentUser.name.split(' ')[0];
  }, [currentUser]);

  // 1. KPIs FINANCEIROS: Receitas realizadas e despesas pagas com comparação percentual real
  const financialKPIs = useMemo(() => {
    if (matchingOverviewData?.financial) {
      const f = matchingOverviewData.financial;
      const hasRecBase =
        f.hasReceitasPrevBase !== undefined
          ? f.hasReceitasPrevBase
          : (f.prevReceitasRealizadas !== undefined
              ? f.prevReceitasRealizadas > 0
              : f.hasPreviousData && f.receitasGrowth !== 0);
      const hasDespBase =
        f.hasDespesasPrevBase !== undefined
          ? f.hasDespesasPrevBase
          : (f.prevDespesasPagas !== undefined
              ? f.prevDespesasPagas > 0
              : f.hasPreviousData && f.despesasGrowth !== 0);

      const recSign = f.receitasGrowth > 0 ? '+' : '';
      const despSign = f.despesasGrowth > 0 ? '+' : '';
      const recGrowth = `${recSign}${f.receitasGrowth.toFixed(1).replace('.', ',')}%`;
      const despGrowth = `${despSign}${f.despesasGrowth.toFixed(1).replace('.', ',')}%`;

      return {
        receitas: f.receitasRealizadas,
        despesas: f.despesasPagas,
        resultadoLiquido: f.resultadoLiquido,
        receitasGrowth: recGrowth,
        receitasDirection: f.receitasGrowth > 0 ? ('up' as const) : f.receitasGrowth < 0 ? ('down' as const) : ('neutral' as const),
        hasReceitasPrevBase: hasRecBase,
        despesasGrowth: despGrowth,
        despesasDirection: f.despesasGrowth > 0 ? ('up' as const) : f.despesasGrowth < 0 ? ('down' as const) : ('neutral' as const),
        hasDespesasPrevBase: hasDespBase,
        hasPreviousData: f.hasPreviousData
      };
    }

    return localFinancialFallback;
  }, [matchingOverviewData, localFinancialFallback]);

  // 2. RESUMO OPERACIONAL: Obras em andamento e frota em operação (sem fallbacks fictícios || 4, || 6, || 10)
  const operationalSummary = useMemo(() => {
    if (overviewData?.operations) {
      return overviewData.operations;
    }

    // Utiliza estritamente o status canônico 'em_andamento' do banco
    const totalProjects = projects.length;
    const activeProjects = projects.filter(p => p.status === 'em_andamento').length;
    const projectPct = totalProjects > 0 ? Math.round((activeProjects / totalProjects) * 100) : 0;

    const totalMachines = machines.length;
    const operatingMachines = machines.filter(m => m.status === 'operando').length;
    const machinePct = totalMachines > 0 ? Math.round((operatingMachines / totalMachines) * 100) : 0;

    return {
      totalProjects,
      activeProjects,
      projectPct,
      totalMachines,
      operatingMachines,
      machinePct
    };
  }, [overviewData, projects, machines]);

  // 3. EVOLUÇÃO FINANCEIRA DIÁRIA: Dados reais por dia no período selecionado
  const financialEvolutionData = useMemo(() => {
    if (matchingOverviewData?.dailyEvolution) {
      return matchingOverviewData.dailyEvolution;
    }
    return localFinancialFallback.dailyEvolution;
  }, [matchingOverviewData, localFinancialFallback.dailyEvolution]);

  // 4. DISPONIBILIDADE DA FROTA: Gráfico Donut (não classifica disponível como pátio/galpão)
  const fleetAvailability = useMemo(() => {
    if (overviewData?.fleetAvailability) {
      const f = overviewData.fleetAvailability;
      return {
        total: f.total,
        operandoPct: f.operatingPct,
        operando: f.operating,
        disponivel: f.available,
        manutencao: f.maintenance,
        reservada: f.reserved,
        indisponivel: f.inactive,
        data: f.data
      };
    }

    const total = machines.length;
    const operando = machines.filter(m => m.status === 'operando').length;
    const disponivel = machines.filter(m => m.status === 'disponivel').length;
    const manutencao = machines.filter(m => m.status === 'manutencao').length;
    const reservada = machines.filter(m => m.status === 'reservada').length;
    const indisponivel = machines.filter(m => m.status === 'inativa').length;
    const operandoPct = total > 0 ? Math.round((operando / total) * 100) : 0;

    const data = [
      { name: 'Em Operação (Obras)', value: operando, color: '#000819' },
      { name: 'Disponível', value: disponivel, color: '#354b60' },
      { name: 'Em Manutenção', value: manutencao, color: '#F59E0B' },
      { name: 'Reservada / Mobilização', value: reservada, color: '#7e878f' },
      { name: 'Indisponível', value: indisponivel, color: '#b8c4cc' }
    ].filter(d => d.value > 0);

    return {
      total,
      operandoPct,
      operando,
      disponivel,
      manutencao,
      reservada,
      indisponivel,
      data
    };
  }, [overviewData, machines]);

  // 5. ÚLTIMAS ORDENS DE MANUTENÇÃO: Ordens reais do PostgreSQL (sem as 3 OSs simuladas)
  const latestMaintenances = useMemo(() => {
    if (overviewData?.recentMaintenances) {
      return overviewData.recentMaintenances.map(m => ({
        id: m.id,
        code: m.code,
        date: formatDateBR(m.date),
        machineName: m.machineName,
        type: m.type,
        status: m.status
      }));
    }

    if (maintenances.length > 0) {
      return maintenances.slice(0, 5).map(m => {
        const machine = machines.find(mach => mach.id === m.machineId);
        const orderDate = m.serviceDate || m.dateScheduled;
        return {
          id: m.id,
          code: m.code,
          date: orderDate ? formatDateBR(orderDate) : '-',
          machineName: machine ? `${machine.name} (${machine.code})` : 'Equipamento',
          type: m.type === 'preventiva' ? 'Preventiva' : 'Corretiva',
          status: m.status === 'concluida' ? 'Concluída' : m.status === 'em_andamento' ? 'Em execução' : 'Pendente'
        };
      });
    }

    return [];
  }, [overviewData, maintenances, machines]);

  // 6. ATIVIDADES RECENTES: Eventos operacionais reais persistidos (sem act-1, act-2, act-3)
  const recentActivities = useMemo(() => {
    if (overviewData?.recentActivities) {
      return overviewData.recentActivities.map(act => {
        let Icon = Bell;
        let iconBg = 'bg-neutral-50 text-neutral-600';

        if (act.type === 'receita') {
          Icon = Wallet;
          iconBg = 'bg-emerald-50 text-[#0CB889]';
        } else if (act.type === 'despesa') {
          Icon = Receipt;
          iconBg = 'bg-rose-50 text-[#F43F5E]';
        } else if (act.type === 'alocacao') {
          Icon = Truck;
          iconBg = 'bg-blue-50 text-[#3478F6]';
        } else if (act.type === 'manutencao') {
          Icon = Wrench;
          iconBg = 'bg-[#f0f5f7] text-[#354b60]';
        } else if (act.type === 'documento') {
          Icon = FileText;
          iconBg = 'bg-purple-50 text-[#8B5CF6]';
        }

        const timeStr = formatDateBR(act.timestamp);
        let valueStr: string | null = null;
        if (act.value != null && canViewFinancial) {
          const prefix = act.type === 'receita' ? '+' : '-';
          valueStr = `${prefix}${formatBRL(act.value)}`;
        }

        return {
          id: act.id,
          type: act.type,
          icon: Icon,
          iconBg,
          title: act.title,
          subtitle: act.subtitle,
          time: timeStr,
          value: valueStr,
          valueColor: act.valueColor || (act.type === 'receita' ? 'text-[#0CB889]' : 'text-[#F43F5E]')
        };
      });
    }
    return [];
  }, [overviewData, canViewFinancial]);

  return (
    <div id="overview-dashboard-view" className="space-y-6 pb-12 select-none relative">
      {/* Toast Discreto de Atualização */}
      {feedback && (
        <div 
          role="status"
          aria-live="polite"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full shadow-md flex items-center gap-2 border text-xs font-semibold backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-2 select-none pointer-events-none ${
            feedback.type === 'success' 
              ? 'bg-neutral-900/95 text-white border-neutral-700/80 shadow-black/20' 
              : 'bg-rose-600 text-white border-rose-500 shadow-rose-950/20'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* 1. Header / Welcoming Block with Quick Action Buttons */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.0, ease: PREMIUM_EASING }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#101828] tracking-tight">
            Olá, {userFirstName}!
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Aqui está o panorama consolidado em tempo real da SYVO Infra.
          </p>
        </div>

        {/* Action Buttons: Atalhos rápidos preservados (desktop) com botão de atualização compacto (mobile) */}
        <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto">
          <button
            id="dashboard-new-project-btn"
            onClick={() => openModal('novo_projeto')}
            className="flex-1 md:flex-initial h-11 px-3 sm:px-5 rounded-xl bg-[#000819] hover:bg-[#354b60] text-white text-xs sm:text-sm font-semibold shadow-xs flex items-center justify-center gap-1.5 sm:gap-2 transition-all active:scale-95 cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span>Nova Obra</span>
          </button>

          <button
            id="dashboard-new-machine-btn"
            onClick={() => openModal('nova_maquina')}
            className="flex-1 md:flex-initial h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-neutral-50 text-[#101828] border border-[#E6EDF5] text-xs sm:text-sm font-semibold shadow-xs flex items-center justify-center gap-1.5 sm:gap-2 transition-all active:scale-95 cursor-pointer min-h-[44px]"
          >
            <Truck className="w-4 h-4 text-neutral-600 shrink-0" />
            <span className="truncate">Cadastrar Máquina</span>
          </button>

          <button
            id="dashboard-mobile-refresh-btn"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            aria-label="Atualizar dados"
            title="Atualizar dados"
            className="md:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white hover:bg-neutral-50 active:scale-95 border border-[#E6EDF5] shadow-xs flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <RefreshCw 
              className={`w-4 h-4 text-[#354b60] transition-transform ${isRefreshing ? 'animate-spin' : ''}`} 
            />
          </button>
        </div>
      </motion.div>

      {/* 2. First Row: 4 Metric Cards */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05, ease: PREMIUM_EASING }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        {canViewFinancial ? (
          <>
            {/* Card 1: Receitas Realizadas */}
            <div className="bg-white rounded-2xl p-5 border border-[#E6EDF5] shadow-xs flex items-center gap-4 h-[124px]">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#0CB889] flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#64748B] truncate">
                    Receitas Realizadas
                  </span>
                  <span className="text-[10px] font-medium text-[#94A3B8] shrink-0">
                    {activePeriodMeta.shortLabel}
                  </span>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#0CB889] tracking-tight truncate mt-0.5 font-mono">
                  {formatBRL(financialKPIs.receitas)}
                </p>
                <div className="flex items-center gap-1.5 mt-1 text-xs truncate">
                  {!activePeriodMeta.hasPrev ? (
                    <span className="text-[#94A3B8]">Acumulado histórico</span>
                  ) : financialKPIs.hasReceitasPrevBase ? (
                    <>
                      <span className="text-[#0CB889] font-bold">
                        {financialKPIs.receitasDirection === 'down'
                          ? '↘'
                          : financialKPIs.receitasDirection === 'up'
                          ? '↗'
                          : '→'}{' '}
                        {financialKPIs.receitasGrowth}
                      </span>
                      <span className="text-[#94A3B8] truncate">{activePeriodMeta.comparisonSuffix}</span>
                    </>
                  ) : (
                    <span className="text-[#94A3B8] truncate">
                      {financialKPIs.receitas > 0 ? 'Sem base no mês anterior' : 'Sem movimentação anterior'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Card 2: Despesas Pagas */}
            <div className="bg-white rounded-2xl p-5 border border-[#E6EDF5] shadow-xs flex items-center gap-4 h-[124px]">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#F43F5E] flex items-center justify-center shrink-0">
                <TrendingDown className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#64748B] truncate">
                    Despesas Pagas
                  </span>
                  <span className="text-[10px] font-medium text-[#94A3B8] shrink-0">
                    {activePeriodMeta.shortLabel}
                  </span>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#F43F5E] tracking-tight truncate mt-0.5 font-mono">
                  {formatBRL(financialKPIs.despesas)}
                </p>
                <div className="flex items-center gap-1.5 mt-1 text-xs truncate">
                  {!activePeriodMeta.hasPrev ? (
                    <span className="text-[#94A3B8]">Acumulado histórico</span>
                  ) : financialKPIs.hasDespesasPrevBase ? (
                    <>
                      <span className="text-[#F43F5E] font-bold">
                        {financialKPIs.despesasDirection === 'down'
                          ? '↘'
                          : financialKPIs.despesasDirection === 'up'
                          ? '↗'
                          : '→'}{' '}
                        {financialKPIs.despesasGrowth}
                      </span>
                      <span className="text-[#94A3B8] truncate">{activePeriodMeta.comparisonSuffix}</span>
                    </>
                  ) : (
                    <span className="text-[#94A3B8] truncate">
                      {financialKPIs.despesas > 0 ? 'Sem base no mês anterior' : 'Sem movimentação anterior'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Card 1 Alternativo Operacional: Total da Frota */}
            <div 
              onClick={() => setActiveTab('machines')}
              className="bg-white rounded-2xl p-5 border border-[#E6EDF5] hover:border-[#354b60]/40 shadow-xs flex items-center gap-4 h-[124px] cursor-pointer transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0">
                <Truck className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-[#64748B]">
                  Total da Frota
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[#101828] font-mono mt-0.5">
                  {operationalSummary.totalMachines}
                </p>
                <span className="text-xs text-[#94A3B8] mt-1 block">
                  máquinas cadastradas
                </span>
              </div>
            </div>

            {/* Card 2 Alternativo Operacional: Máquinas Disponíveis */}
            <div 
              onClick={() => setActiveTab('machines')}
              className="bg-white rounded-2xl p-5 border border-[#E6EDF5] hover:border-blue-200 shadow-xs flex items-center gap-4 h-[124px] cursor-pointer transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#3478F6] flex items-center justify-center shrink-0">
                <Truck className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-[#64748B]">
                  Máquinas Disponíveis
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[#3478F6] font-mono mt-0.5">
                  {fleetAvailability.disponivel}
                </p>
                <span className="text-xs text-[#94A3B8] mt-1 block">
                  prontas para mobilização
                </span>
              </div>
            </div>
          </>
        )}

        {/* Card 3: Obras Ativas (em_andamento) */}
        <div 
          onClick={() => setActiveTab('projects')}
          className="bg-white rounded-2xl p-5 border border-[#E6EDF5] hover:border-blue-200 shadow-xs flex items-center gap-4 h-[124px] cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#3478F6] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <HardHat className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#64748B] truncate">
                Obras em Andamento
              </span>
              <span className="text-[10px] font-medium text-[#94A3B8] shrink-0">
                Situação atual
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-bold text-[#101828] font-mono">
                {operationalSummary.activeProjects}
              </span>
              <span className="text-xs text-[#94A3B8]">
                de {operationalSummary.totalProjects} canteiros
              </span>
            </div>
            {/* Progress bar */}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-[#3478F6] rounded-full transition-all duration-500" 
                  style={{ width: `${operationalSummary.projectPct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {operationalSummary.projectPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Máquinas em Operação */}
        <div 
          onClick={() => setActiveTab('machines')}
          className="bg-white rounded-2xl p-5 border border-[#E6EDF5] hover:border-[#354b60]/40 shadow-xs flex items-center gap-4 h-[124px] cursor-pointer transition-all group"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Truck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#64748B] truncate">
                Máquinas em Operação
              </span>
              <span className="text-[10px] font-medium text-[#94A3B8] shrink-0">
                Situação atual
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-bold text-[#101828] font-mono">
                {operationalSummary.operatingMachines}
              </span>
              <span className="text-xs text-[#94A3B8]">
                de {operationalSummary.totalMachines} máquinas
              </span>
            </div>
            {/* Progress bar */}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-[#000819] rounded-full transition-all duration-500" 
                  style={{ width: `${operationalSummary.machinePct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {operationalSummary.machinePct}%
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 3. Second Row: Evolução Financeira & Disponibilidade da Frota */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1, ease: PREMIUM_EASING }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        {/* Left: Evolução Financeira (8 cols) ou Panorama Operacional */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-[#E6EDF5] shadow-xs flex flex-col justify-between">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#101828]">
                  {canViewFinancial ? 'Evolução Financeira Diária' : 'Atividade Operacional'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {canViewFinancial
                    ? `Receitas e despesas liquidadas em ${activePeriodMeta.fullLabel}`
                    : 'Movimentações e alocações recentes'}
                </p>
              </div>
            </div>

            {/* Controls: Filtro de Período Real e Dinâmico (America/Fortaleza) */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <select
                  id="dashboard-period-filter"
                  aria-label="Selecionar período do Dashboard"
                  value={periodFilter}
                  onFocus={() => syncCalendarReference()}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    periodFilterRef.current = nextVal;
                    setPeriodFilter(nextVal);
                  }}
                  className="pl-3 pr-8 py-1.5 bg-white text-xs font-semibold text-neutral-700 rounded-xl border border-neutral-200/90 hover:border-neutral-300 focus:border-[#000819] outline-none transition-all appearance-none cursor-pointer"
                >
                  <option value="este_mes">
                    Mês Atual ({formatMonthYearBR(calendarRef.year, calendarRef.month)})
                  </option>
                  <option value="mes_anterior">
                    Mês Anterior ({formatMonthYearBR(prevMonthRef.year, prevMonthRef.month)})
                  </option>
                  <option value="30dias">Últimos 30 dias</option>
                  <option value="ano_atual">Ano Atual ({calendarRef.year})</option>
                  <option value="todos">Todo o Histórico</option>
                  <optgroup label="Selecionar Mês (Histórico)">
                    {historicalMonthOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 rotate-90 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {canViewFinancial ? (
            <>
              {/* Legend */}
              <div className="flex items-center justify-end gap-5 mb-2 text-xs font-medium">
                <span className="flex items-center gap-1.5 text-neutral-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0CB889]" />
                  <span>Receitas</span>
                </span>
                <span className="flex items-center gap-1.5 text-neutral-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E]" />
                  <span>Despesas</span>
                </span>
                <span className="flex items-center gap-1.5 text-neutral-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#354b60]" />
                  <span>Resultado</span>
                </span>
              </div>

              {/* Chart com dados reais ou estado vazio limpo */}
              <div className="h-64 sm:h-72 lg:h-80 w-full">
                {financialEvolutionData.length === 0 ? (
                  <div className="h-full w-full flex flex-col items-center justify-center text-center p-6 bg-neutral-50/60 rounded-xl border border-dashed border-neutral-200">
                    <TrendingUp className="w-8 h-8 text-neutral-300 mb-2" />
                    <p className="text-xs font-semibold text-neutral-600">
                      Nenhuma movimentação financeira liquidada no período
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Os recebimentos e pagamentos confirmados serão refletidos aqui automaticamente.
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={financialEvolutionData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                      <XAxis 
                        dataKey="periodo" 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fontSize: 11, fill: '#64748B' }} 
                      />
                      <YAxis 
                        tickLine={false} 
                        axisLine={false} 
                        tick={{ fontSize: 11, fill: '#64748B' }} 
                        tickFormatter={(val) => val === 0 ? 'R$ 0' : `R$ ${val / 1000}k`} 
                      />
                      <Tooltip 
                        formatter={(val: any, name: any) => [
                          formatBRL(Number(val)), 
                          name === 'receitas' ? 'Receitas' : name === 'despesas' ? 'Despesas' : 'Resultado'
                        ]}
                        contentStyle={{ 
                          backgroundColor: '#FFFFFF', 
                          borderRadius: '12px', 
                          border: '1px solid #E6EDF5', 
                          boxShadow: '0 8px 16px -4px rgba(0, 0, 0, 0.08)',
                          fontSize: '12px'
                        }}
                      />
                      <Bar dataKey="receitas" fill="#0CB889" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={true} animationDuration={800} animationEasing="ease-out" />
                      <Bar dataKey="despesas" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={true} animationDuration={800} animationEasing="ease-out" />
                      <Line 
                        type="monotone" 
                        dataKey="resultado" 
                        stroke="#354b60" 
                        strokeWidth={2.5} 
                        dot={{ r: 4, fill: '#354b60', strokeWidth: 2, stroke: '#FFFFFF' }}
                        activeDot={{ r: 6 }}
                        isAnimationActive={true}
                        animationDuration={900}
                        animationEasing="ease-out"
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </>
          ) : (
            <div className="h-64 sm:h-72 lg:h-80 w-full flex flex-col items-center justify-center text-center p-6 bg-neutral-50/50 rounded-xl border border-neutral-200">
              <Truck className="w-10 h-10 text-[#354b60] mb-2" />
              <p className="text-sm font-semibold text-neutral-800">
                Acompanhamento Operacional da Frota
              </p>
              <p className="text-xs text-neutral-500 mt-1 max-w-md">
                Você está conectado com o perfil operacional. Utilize o painel de máquinas e obras para consultar detalhes de mobilização.
              </p>
            </div>
          )}
        </div>

        {/* Right: Disponibilidade da Frota (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 border border-[#E6EDF5] shadow-xs flex flex-col justify-between">
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#101828]">
                Disponibilidade da Frota
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('machines')}
              className="text-xs text-[#354b60] hover:text-[#354b60] font-semibold flex items-center gap-0.5 cursor-pointer"
            >
              Ver frota <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Donut Chart Container */}
          <div className="h-48 w-full relative flex items-center justify-center">
            {fleetAvailability.data.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-neutral-400 text-xs">
                <Truck className="w-6 h-6 mb-1 text-neutral-300" />
                <span>Nenhuma máquina cadastrada</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fleetAvailability.data}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={true}
                    animationDuration={800}
                    animationEasing="ease-out"
                  >
                    {fleetAvailability.data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(val: any, name: any) => [`${val} máquina(s)`, name]} 
                  />
                </PieChart>
              </ResponsiveContainer>
            )}

            {/* Central Donut Stat */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-[#101828] font-mono leading-none">
                {fleetAvailability.operandoPct}%
              </span>
              <span className="text-[10px] text-[#94A3B8] uppercase tracking-wider font-bold mt-1">
                EM OPERAÇÃO
              </span>
            </div>
          </div>

          {/* Legend with Status and Real Counts (Não classifica automaticamente como pátio/galpão) */}
          <div className="space-y-2 pt-2 border-t border-neutral-100 text-xs">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#000819] shrink-0" />
                <span>Em Operação (Obras)</span>
              </span>
              <span className="font-bold text-[#101828] font-mono">
                {fleetAvailability.operando}
              </span>
            </div>

            <div className="flex items-center justify-between text-[#64748B]">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#354b60] shrink-0" />
                <span>Disponível</span>
              </span>
              <span className="font-bold text-[#101828] font-mono">
                {fleetAvailability.disponivel}
              </span>
            </div>

            <div className="flex items-center justify-between text-[#64748B]">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
                <span>Em Manutenção</span>
              </span>
              <span className="font-bold text-[#101828] font-mono">
                {fleetAvailability.manutencao}
              </span>
            </div>

            {fleetAvailability.reservada > 0 && (
              <div className="flex items-center justify-between text-[#64748B]">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7e878f] shrink-0" />
                  <span>Reservada / Mobilização</span>
                </span>
                <span className="font-bold text-[#101828] font-mono">
                  {fleetAvailability.reservada}
                </span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* 4. Third Row: Últimas Ordens de Manutenção & Atividades Recentes */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15, ease: PREMIUM_EASING }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-5"
      >
        {/* Left: Últimas Ordens de Manutenção (Dados Reais) */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E6EDF5] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#101828]">
                Últimas Ordens de Manutenção
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('maintenance')}
              className="text-xs text-[#354b60] hover:text-[#354b60] font-semibold flex items-center gap-0.5 cursor-pointer"
            >
              Ver todas <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-100 text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                  <th className="pb-3 font-semibold">CÓDIGO</th>
                  <th className="pb-3 font-semibold">DATA</th>
                  <th className="pb-3 font-semibold">MÁQUINA</th>
                  <th className="pb-3 font-semibold">TIPO</th>
                  <th className="pb-3 font-semibold">STATUS</th>
                  <th className="pb-3 font-semibold text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100/80">
                {latestMaintenances.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-neutral-400">
                      Nenhuma ordem de manutenção registrada.
                    </td>
                  </tr>
                ) : (
                  latestMaintenances.map((order) => (
                    <tr 
                      key={order.id} 
                      onClick={() => setActiveTab('maintenance')}
                      className="hover:bg-neutral-50/60 cursor-pointer transition-colors group"
                    >
                      <td className="py-3 font-bold text-neutral-900 font-mono">
                        {order.code}
                      </td>
                      <td className="py-3 text-neutral-600">
                        {order.date}
                      </td>
                      <td className="py-3 font-semibold text-neutral-900">
                        {order.machineName}
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          order.type === 'Preventiva' 
                            ? 'bg-blue-50 text-blue-600' 
                            : 'bg-rose-50 text-rose-600'
                        }`}>
                          {order.type}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="flex items-center gap-1.5 font-semibold text-[11px]">
                          <span className={`w-2 h-2 rounded-full ${
                            order.status === 'Concluída' 
                              ? 'bg-[#0CB889]' 
                              : order.status === 'Em execução' 
                              ? 'bg-[#F43F5E]' 
                              : 'bg-[#F59E0B]'
                          }`} />
                          <span className={
                            order.status === 'Concluída' 
                              ? 'text-[#0CB889]' 
                              : order.status === 'Em execução' 
                              ? 'text-[#F43F5E]' 
                              : 'text-[#F59E0B]'
                          }>
                            {order.status}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <ChevronRight className="w-4 h-4 text-neutral-300 group-hover:text-neutral-700 transition-colors inline" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Atividades Recentes (Eventos Reais Persistidos) */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E6EDF5] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#f0f5f7] text-[#354b60] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#101828]">
                Atividades Recentes
              </h2>
            </div>
            <button
              onClick={() => setActiveTab(canViewFinancial ? 'finance' : 'machines')}
              className="text-xs text-[#354b60] hover:text-[#354b60] font-semibold flex items-center gap-0.5 cursor-pointer"
            >
              Ver todas <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Activities Timeline */}
          <div className="space-y-4">
            {recentActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-400">
                Nenhuma atividade recente registrada no sistema.
              </div>
            ) : (
              recentActivities.map((act) => {
                const Icon = act.icon;
                return (
                  <div 
                    key={act.id}
                    className="flex items-start justify-between gap-3 p-2 hover:bg-neutral-50/70 rounded-xl transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${act.iconBg}`}>
                        <Icon className="w-4 h-4 stroke-[2.2]" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#101828]">
                          {act.title}
                        </p>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {act.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] text-[#94A3B8] block">
                        {act.time}
                      </span>
                      {act.value && (
                        <span className={`text-xs font-bold font-mono mt-0.5 block ${act.valueColor}`}>
                          {act.value}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default OverviewDashboard;
