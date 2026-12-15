import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  CheckCircle2, 
  Repeat,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Building2,
  Truck,
  Edit,
  Trash2,
  Power,
  RotateCcw,
  Loader2,
  X
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { 
  formatBRL, 
  formatDateBR, 
  getFinancialStatusBadge, 
  getCategoryLabel 
} from '@/shared/utils/formatters';
import { getFortalezaDateParts } from '@/shared/utils/calendar';
import { 
  matchesFinancialEntrySearch, 
  isEntryInSelectedPeriod, 
  isDateInYearMonth 
} from '@/shared/utils/financialSearch';
import { FinancialEntry, FinancialRecurrence, RecurrenceType } from '@/shared/types';
import { getDaysInMonth } from '@/shared/services/financialRecurrenceService';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING, tabIndicatorTransition } from '@/shared/animations/motionVariants';

type MainFinanceTab = 'movimentacoes' | 'receber' | 'pagar' | 'recorrencias';
type RecurrenceSubTab = 'despesas' | 'receitas';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const FinanceModule: React.FC = () => {
  const { 
    currentUser,
    financialEntries, 
    recurrences,
    financialSummary,
    isLoadingFinancial,
    refreshFinancial,
    projects, 
    machines,
    openModal,
    registerPayment,
    deleteFinancialEntry,
    toggleRecurrenceStatus,
    deleteRecurrence,
    generateRecurrences
  } = useApp();

  // RBAC: Administrador e Gestor gerenciam; Operacional somente consulta
  const userRole = (currentUser?.role || '').toLowerCase();
  const canManage = userRole === 'administrador' || userRole === 'gestor';

  // 1. SELETOR GLOBAL DE MÊS E ANO (Referência America/Fortaleza)
  const { year: currentSystemYear, month: currentSystemMonth } = getFortalezaDateParts();

  const [selectedYear, setSelectedYear] = useState<number>(currentSystemYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentSystemMonth);

  // Competência selecionada (YYYY-MM)
  const selectedCompetence = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  // 2. NAVEGAÇÃO DE ABAS E FILTROS
  const [activeTab, setActiveTab] = useState<MainFinanceTab>('movimentacoes');
  const [recurrenceSubTab, setRecurrenceSubTab] = useState<RecurrenceSubTab>('despesas');

  // Filtros locais e de servidor da listagem
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [typeFilter, setTypeFilter] = useState<string>('todos');
  const [projectFilter, setProjectFilter] = useState<string>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todos');

  // Paginação controlada (reinicia na página 1 ao alterar pesquisa, aba, mês ou filtros)
  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Debounce do termo de pesquisa para evitar chamadas excessivas à API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  // Reinicia a paginação para a primeira página ao alterar busca, período, aba ou filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedYear, selectedMonth, activeTab, statusFilter, typeFilter, projectFilter, categoryFilter]);

  // Sincroniza dados financeiros do mês selecionado e termo de busca via backend Go + PostgreSQL
  useEffect(() => {
    refreshFinancial(selectedYear, selectedMonth, debouncedSearchTerm);
  }, [selectedYear, selectedMonth, debouncedSearchTerm, refreshFinancial]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const handleResetToCurrentMonth = () => {
    const latest = getFortalezaDateParts();
    setSelectedYear(latest.year);
    setSelectedMonth(latest.month);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setCurrentPage(1);
  };

  const handleClearAllFilters = () => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
    setStatusFilter('todos');
    setTypeFilter('todos');
    setProjectFilter('todos');
    setCategoryFilter('todos');
    setCurrentPage(1);
  };

  const isCurrentMonthSelected = selectedYear === currentSystemYear && selectedMonth === currentSystemMonth;

  // Helper para verificar correspondência de data com o mês selecionado
  const isInSelectedMonth = (dateStr?: string): boolean => {
    return isDateInYearMonth(dateStr, selectedYear, selectedMonth);
  };

  // 3. INDICADORES DO MÊS SELECIONADO (BASEADOS EM DADOS REAIS)
  // Regra do usuário:
  // - Para movimentações realizadas: utilizar a data efetiva de liquidação (paymentDate).
  // - Para títulos pendentes: utilizar o vencimento (dueDate).
  // - Não considerar contas pendentes como dinheiro já recebido ou pago.
  const monthlyMetrics = useMemo(() => {
    if (financialSummary) {
      return financialSummary;
    }

    // 1. Receitas efetivamente recebidas no mês (por paymentDate ou liquidação)
    const receitasRecebidas = financialEntries
      .filter(f => f.type === 'receita' && (f.status === 'pago' || f.status === 'parcial') && isInSelectedMonth(f.paymentDate || f.dueDate))
      .reduce((acc, f) => acc + (f.paidAmount || (f.status === 'pago' ? f.amount : 0)), 0);

    // 2. Despesas efetivamente pagas no mês (por paymentDate ou liquidação)
    const despesasPagas = financialEntries
      .filter(f => f.type === 'despesa' && (f.status === 'pago' || f.status === 'parcial') && isInSelectedMonth(f.paymentDate || f.dueDate))
      .reduce((acc, f) => acc + (f.paidAmount || (f.status === 'pago' ? f.amount : 0)), 0);

    // 3. Resultado realizado no mês
    const resultadoRealizado = receitasRecebidas - despesasPagas;

    // 4. Contas a receber pendentes com vencimento no mês (considerando saldo pendente de amortizações parciais)
    const aReceberPendente = financialEntries
      .filter(f => f.type === 'receita' && (f.status === 'pendente' || f.status === 'vencido' || f.status === 'parcial') && isInSelectedMonth(f.dueDate))
      .reduce((acc, f) => acc + (f.amount - (f.paidAmount || 0)), 0);

    // 5. Contas a pagar pendentes com vencimento no mês (considerando saldo pendente de amortizações parciais)
    const aPagarPendente = financialEntries
      .filter(f => f.type === 'despesa' && (f.status === 'pendente' || f.status === 'vencido' || f.status === 'parcial') && isInSelectedMonth(f.dueDate))
      .reduce((acc, f) => acc + (f.amount - (f.paidAmount || 0)), 0);

    // 6. Saldo global acumulado em caixa (todas as liquidações históricas até o momento)
    const totalHistoricoRecebido = financialEntries
      .filter(f => f.type === 'receita' && f.status === 'pago')
      .reduce((acc, f) => acc + (f.paidAmount || f.amount), 0);
    const totalHistoricoPago = financialEntries
      .filter(f => f.type === 'despesa' && f.status === 'pago')
      .reduce((acc, f) => acc + (f.paidAmount || f.amount), 0);
    const saldoCaixaAcumulado = totalHistoricoRecebido - totalHistoricoPago;

    return {
      receitasRecebidas,
      despesasPagas,
      resultadoRealizado,
      aReceberPendente,
      aPagarPendente,
      saldoCaixaAcumulado
    };
  }, [financialSummary, financialEntries, selectedYear, selectedMonth]);

  // 4. LISTAGENS FILTRADAS POR MÊS E CRITÉRIOS
  // Movimentações: lançamentos com liquidação no mês selecionado OU lançamentos com vencimento programado no mês
  const monthlyMovimentacoes = useMemo(() => {
    return financialEntries.filter(f => {
      if (!isEntryInSelectedPeriod(f, selectedYear, selectedMonth, 'movimentacoes')) return false;
      if (typeFilter !== 'todos' && f.type !== typeFilter) return false;
      if (statusFilter !== 'todos') {
        if (f.status !== statusFilter) return false;
      } else {
        // Por padrão na visão operacional (status = 'todos'), exclui lançamentos cancelados da contagem e listagem
        if (f.status === 'cancelado') return false;
      }
      if (projectFilter !== 'todos' && f.projectId !== projectFilter) return false;

      if (searchTerm.trim()) {
        return matchesFinancialEntrySearch(f, searchTerm, projects, machines);
      }
      return true;
    });
  }, [financialEntries, selectedYear, selectedMonth, typeFilter, statusFilter, projectFilter, searchTerm, projects, machines]);

  // Contas a Receber: receitas elegíveis no mês selecionado
  const monthlyReceber = useMemo(() => {
    return financialEntries.filter(f => {
      if (f.type !== 'receita') return false;
      if (!isEntryInSelectedPeriod(f, selectedYear, selectedMonth, 'movimentacoes')) return false;
      if (statusFilter !== 'todos') {
        if (f.status !== statusFilter) return false;
      } else {
        if (f.status === 'cancelado') return false;
      }
      if (projectFilter !== 'todos' && f.projectId !== projectFilter) return false;
      if (categoryFilter !== 'todos' && f.category !== categoryFilter) return false;

      if (searchTerm.trim()) {
        return matchesFinancialEntrySearch(f, searchTerm, projects, machines);
      }
      return true;
    });
  }, [financialEntries, selectedYear, selectedMonth, statusFilter, projectFilter, categoryFilter, searchTerm, projects, machines]);

  // Contas a Pagar: despesas elegíveis no mês selecionado
  const monthlyPagar = useMemo(() => {
    return financialEntries.filter(f => {
      if (f.type !== 'despesa') return false;
      if (!isEntryInSelectedPeriod(f, selectedYear, selectedMonth, 'movimentacoes')) return false;
      if (statusFilter !== 'todos') {
        if (f.status !== statusFilter) return false;
      } else {
        if (f.status === 'cancelado') return false;
      }
      if (projectFilter !== 'todos' && f.projectId !== projectFilter) return false;
      if (categoryFilter !== 'todos' && f.category !== categoryFilter) return false;

      if (searchTerm.trim()) {
        return matchesFinancialEntrySearch(f, searchTerm, projects, machines);
      }
      return true;
    });
  }, [financialEntries, selectedYear, selectedMonth, statusFilter, projectFilter, categoryFilter, searchTerm, projects, machines]);

  // Paginação das 3 abas operacionais
  const paginatedMovimentacoes = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return monthlyMovimentacoes.slice(start, start + ITEMS_PER_PAGE);
  }, [monthlyMovimentacoes, currentPage]);

  const paginatedReceber = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return monthlyReceber.slice(start, start + ITEMS_PER_PAGE);
  }, [monthlyReceber, currentPage]);

  const paginatedPagar = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return monthlyPagar.slice(start, start + ITEMS_PER_PAGE);
  }, [monthlyPagar, currentPage]);

  const hasActiveSearch = searchTerm.trim().length > 0;
  const hasActiveDropdownFilter =
    statusFilter !== 'todos' ||
    typeFilter !== 'todos' ||
    projectFilter !== 'todos' ||
    categoryFilter !== 'todos';

  // Diagnóstico contextual quando uma busca não encontra registros na aba/filtros ativos
  const searchDiagnosticMessage = useMemo(() => {
    if (!hasActiveSearch) return null;
    const periodEntriesMatchingQuery = financialEntries.filter(
      f =>
        isEntryInSelectedPeriod(f, selectedYear, selectedMonth, 'movimentacoes') &&
        matchesFinancialEntrySearch(f, searchTerm, projects, machines)
    );
    if (periodEntriesMatchingQuery.length === 0) {
      return `A busca interna consulta os lançamentos de ${MONTH_NAMES[selectedMonth - 1]}/${selectedYear} (diferente da Busca Global, que pesquisa em qualquer período).`;
    }
    const cancelledCount = periodEntriesMatchingQuery.filter(f => f.status === 'cancelado').length;
    if (cancelledCount > 0 && statusFilter === 'todos') {
      return `Há ${cancelledCount} lançamento(s) correspondente(s) neste período com status Cancelado (ocultos na visão operacional padrão).`;
    }
    if (activeTab === 'receber' && periodEntriesMatchingQuery.some(f => f.type === 'despesa' && f.status !== 'cancelado')) {
      return `O termo pesquisado corresponde a lançamento(s) de Despesa neste período (consulte a aba Movimentações ou Contas a Pagar).`;
    }
    if (activeTab === 'pagar' && periodEntriesMatchingQuery.some(f => f.type === 'receita' && f.status !== 'cancelado')) {
      return `O termo pesquisado corresponde a lançamento(s) de Receita neste período (consulte a aba Movimentações ou Contas a Receber).`;
    }
    if (hasActiveDropdownFilter) {
      return `Existem lançamentos no período para "${searchTerm.trim()}", porém estão ocultos pelos filtros ativos de status, tipo ou obra.`;
    }
    return null;
  }, [hasActiveSearch, financialEntries, selectedYear, selectedMonth, searchTerm, projects, machines, statusFilter, activeTab, hasActiveDropdownFilter]);

  // Recorrências filtradas
  const despesasRecorrentes = useMemo(() => {
    return recurrences.filter(r => r.type === 'despesa');
  }, [recurrences]);

  const receitasRecorrentes = useMemo(() => {
    return recurrences.filter(r => r.type === 'receita');
  }, [recurrences]);

  // Ações de baixa direta com bloqueio para títulos cancelados
  const handleDarBaixa = (entry: FinancialEntry) => {
    if (!canManage) return;
    if (entry.status === 'cancelado') {
      alert('Não é permitido registrar pagamentos ou dar baixa em um título cancelado.');
      return;
    }
    openModal('registrar_pagamento', entry);
  };

  const handleExcluirLancamento = async (entry: FinancialEntry) => {
    if (!canManage) return;
    const confirmDelete = window.confirm(`Deseja realmente cancelar o lançamento ${entry.code} (${entry.description})?`);
    if (confirmDelete) {
      const res = await deleteFinancialEntry(entry.id);
      if (res && !res.success) {
        alert(res.message || 'Erro ao cancelar lançamento.');
      }
    }
  };

  const handleExcluirRecorrencia = async (rec: FinancialRecurrence) => {
    if (!canManage) return;
    const confirmDelete = window.confirm(
      `Deseja excluir definitivamente a regra recorrente "${rec.description}"?\n\n` +
      `• A regra será removida e não gerará parcelas em meses futuros.\n` +
      `• Todos os lançamentos ainda pendentes vinculados a ela serão cancelados e removidos da visão operacional.\n` +
      `• Lançamentos e parcelas já pagas ou amortizadas serão preservados integralmente no histórico financeiro.`
    );
    if (confirmDelete) {
      const res = await deleteRecurrence(rec.id);
      if (res && !res.success) {
        alert(res.message || 'Erro ao excluir regra recorrente.');
      }
    }
  };

  const handleToggleRecurrence = async (rec: FinancialRecurrence) => {
    if (!canManage) return;
    const res = await toggleRecurrenceStatus(rec.id);
    if (res && !res.success) {
      alert(res.message || 'Erro ao alterar status da regra recorrente.');
    }
  };

  return (
    <div id="finance-module-view" className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* 1. SELETOR GLOBAL DE MÊS E ANO */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold text-neutral-900 tracking-tight">
              Gestão Financeira & Fluxo de Caixa
            </h1>
            {isLoadingFinancial && (
              <Loader2 className="w-4 h-4 text-orange-600 animate-spin" />
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Controle de competência mensal, liquidações, contas a pagar, receber e automação de recorrências.
          </p>
        </div>

        {/* Barra de Período Mensal */}
        <div className="flex items-center gap-2.5 bg-neutral-50 p-1.5 rounded-xl border border-neutral-200 self-start md:self-auto">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-lg bg-white hover:bg-neutral-100 text-neutral-700 shadow-xs transition-colors cursor-pointer"
            title="Mês Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-3 py-1">
            <Calendar className="w-4 h-4 text-orange-600 shrink-0" />
            <div className="text-center">
              <span className="text-sm font-bold text-neutral-900 block leading-tight">
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
              </span>
              <span className="text-[10px] text-neutral-400 font-medium">
                01/{String(selectedMonth).padStart(2, '0')} a {getDaysInMonth(selectedYear, selectedMonth)}/{String(selectedMonth).padStart(2, '0')}/{selectedYear}
              </span>
            </div>
          </div>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg bg-white hover:bg-neutral-100 text-neutral-700 shadow-xs transition-colors cursor-pointer"
            title="Próximo Mês"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {!isCurrentMonthSelected && (
            <button
              onClick={handleResetToCurrentMonth}
              className="ml-1 px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 bg-orange-100/70 hover:bg-orange-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              title="Voltar ao mês atual"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Atual</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. 5 INDICADORES DO MÊS SELECIONADO + SALDO DE CAIXA */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* KPI 1: Receitas Efetivamente Recebidas */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Receitas Recebidas</span>
            <span className="p-1 rounded-md bg-emerald-50 text-emerald-600">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-emerald-700 font-mono mt-0.5">
            {formatBRL(monthlyMetrics.receitasRecebidas)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Efetivamente liquidado no mês</p>
        </div>

        {/* KPI 2: Despesas Efetivamente Pagas */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Despesas Pagas</span>
            <span className="p-1 rounded-md bg-rose-50 text-rose-600">
              <ArrowDownRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-rose-700 font-mono mt-0.5">
            {formatBRL(monthlyMetrics.despesasPagas)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Efetivamente pago no mês</p>
        </div>

        {/* KPI 3: Resultado Realizado */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Resultado do Mês</span>
            <span className={`p-1 rounded-md ${monthlyMetrics.resultadoRealizado >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              <DollarSign className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className={`text-lg sm:text-xl font-bold font-mono mt-0.5 ${
            monthlyMetrics.resultadoRealizado >= 0 ? 'text-emerald-700' : 'text-rose-700'
          }`}>
            {formatBRL(monthlyMetrics.resultadoRealizado)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Recebimentos menos pagamentos</p>
        </div>

        {/* KPI 4: Contas a Receber Pendentes */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">A Receber no Mês</span>
            <span className="p-1 rounded-md bg-amber-50 text-amber-600">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-amber-700 font-mono mt-0.5">
            {formatBRL(monthlyMetrics.aReceberPendente)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Títulos a vencer/vencidos</p>
        </div>

        {/* KPI 5: Contas a Pagar Pendentes */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">A Pagar no Mês</span>
            <span className="p-1 rounded-md bg-purple-50 text-purple-600">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-purple-700 font-mono mt-0.5">
            {formatBRL(monthlyMetrics.aPagarPendente)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-1">Compromissos pendentes</p>
        </div>
      </div>

      {/* 3. NAVEGAÇÃO DE ABAS REORGANIZADA (Conforme Seção 2) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-neutral-200 pb-1">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium scrollbar-none relative">
          {[
            { id: 'movimentacoes', label: '1. Movimentações / Fluxo de Caixa', count: monthlyMovimentacoes.length },
            { id: 'receber', label: '2. Contas a Receber', count: monthlyReceber.length },
            { id: 'pagar', label: '3. Contas a Pagar', count: monthlyPagar.length },
            { id: 'recorrencias', label: '4. Recorrências', count: recurrences.length },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as MainFinanceTab)}
                className={`px-3.5 py-2 sm:py-2.5 rounded-t-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer relative ${
                  isActive 
                    ? 'text-orange-600 font-bold bg-orange-50/40' 
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <span className="relative z-10">{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold relative z-10 transition-colors ${
                    isActive ? 'bg-orange-200/80 text-orange-900' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="finance-main-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
                    transition={tabIndicatorTransition}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Botões de Ação Rápida */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {canManage && activeTab === 'receber' && (
            <button
              onClick={() => openModal('nova_conta_receber')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Conta a Receber</span>
            </button>
          )}

          {canManage && activeTab === 'pagar' && (
            <button
              onClick={() => openModal('nova_conta_pagar')}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Conta a Pagar</span>
            </button>
          )}

          {canManage && activeTab === 'recorrencias' && (
            <button
              onClick={() => openModal('nova_recorrencia', { type: recurrenceSubTab === 'despesas' ? 'despesa' : 'receita' })}
              className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Nova Regra Recorrente</span>
            </button>
          )}
        </div>
      </div>

      {/* Animated Tab Content Wrapper */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: PREMIUM_EASING }}
        >
      {/* 4. ABA 1: MOVIMENTAÇÕES / FLUXO DE CAIXA */}
      {activeTab === 'movimentacoes' && (
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                Movimentações & Fluxo de Caixa — {MONTH_NAMES[selectedMonth - 1]}/{selectedYear}
              </h3>
              <p className="text-xs text-neutral-500">
                Lançamentos liquidados e programados correspondentes ao período selecionado
              </p>
            </div>

            {/* Filtros da Listagem */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar favorecido, descrição, código..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-7 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-52 sm:w-64"
                />
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    title="Limpar pesquisa"
                    className="absolute right-2 top-2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todos os Tipos</option>
                <option value="receita">Receitas (Entradas)</option>
                <option value="despesa">Despesas (Saídas)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todos os Status</option>
                <option value="pago">Liquidado / Pago</option>
                <option value="pendente">Pendente</option>
                <option value="parcial">Parcial</option>
                <option value="vencido">Vencido</option>
              </select>

              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todas as Obras</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 font-semibold uppercase tracking-wider text-[11px] bg-neutral-50/50">
                  <th className="py-2.5 px-3">Data / Competência</th>
                  <th className="py-2.5 px-3">Favorecido / Cliente</th>
                  <th className="py-2.5 px-3">Descrição</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3 text-right">Valor</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {paginatedMovimentacoes.map((item) => {
                  const isRec = item.type === 'receita';
                  const statusBadge = getFinancialStatusBadge(item.status);
                  const effectiveDate = item.paymentDate ? formatDateBR(item.paymentDate) : formatDateBR(item.dueDate);

                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-mono font-medium text-neutral-900 block">{effectiveDate}</span>
                        {item.paymentDate && (
                          <span className="text-[10px] text-emerald-600 font-semibold">Liquidado</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-semibold text-neutral-900">{item.entityName}</td>
                      <td className="py-3 px-3 text-neutral-700">
                        <p className="line-clamp-1">{item.description}</p>
                        {item.invoiceNumber && (
                          <span className="text-[10px] text-neutral-400 font-mono">{item.invoiceNumber}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-neutral-600">{getCategoryLabel(item.category)}</td>
                      <td className="py-3 px-3">
                        {item.originType === 'recorrente' || item.recurrenceId ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                            <Repeat className="w-3 h-3" />
                            Recorrente
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
                            Avulso
                          </span>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-bold ${
                        isRec ? 'text-emerald-700' : 'text-neutral-900'
                      }`}>
                        <div>{isRec ? '+' : '-'}{formatBRL(item.amount)}</div>
                        {item.status === 'parcial' && item.paidAmount !== undefined && (
                          <div className="text-[10px] font-normal text-amber-700 font-sans">
                            {isRec ? 'Recebido' : 'Pago'}: {formatBRL(item.paidAmount)} | Saldo: {formatBRL(item.amount - item.paidAmount)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {item.status === 'cancelado' ? (
                          <span className="text-[11px] text-neutral-400 font-medium">Cancelado</span>
                        ) : item.status !== 'pago' ? (
                          canManage ? (
                            <button
                              onClick={() => handleDarBaixa(item)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-200 cursor-pointer"
                            >
                              Dar Baixa
                            </button>
                          ) : (
                            <span className="text-[11px] text-amber-600 font-medium">Pendente</span>
                          )
                        ) : (
                          <span className="text-[11px] text-neutral-400 font-medium">Concluído</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {monthlyMovimentacoes.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-neutral-500">
                      {hasActiveSearch || hasActiveDropdownFilter ? (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-neutral-700">
                            Nenhum lançamento encontrado para esta pesquisa no período selecionado.
                          </p>
                          {searchDiagnosticMessage && (
                            <p className="text-[11px] text-neutral-500 max-w-xl mx-auto">
                              {searchDiagnosticMessage}
                            </p>
                          )}
                          <div className="flex items-center justify-center gap-2 pt-1">
                            {hasActiveSearch && (
                              <button
                                type="button"
                                onClick={handleClearSearch}
                                className="px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar pesquisa
                              </button>
                            )}
                            {hasActiveDropdownFilter && (
                              <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="px-3 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar filtros
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span>
                          Nenhuma movimentação registrada no mês de {MONTH_NAMES[selectedMonth - 1]} de {selectedYear}.
                        </span>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {monthlyMovimentacoes.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between pt-3 border-t border-neutral-100 text-xs text-neutral-500">
              <span>
                Exibindo {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, monthlyMovimentacoes.length)} de {monthlyMovimentacoes.length} lançamentos
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="px-2 font-medium text-neutral-700">
                  Página {currentPage} de {Math.ceil(monthlyMovimentacoes.length / ITEMS_PER_PAGE)}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= Math.ceil(monthlyMovimentacoes.length / ITEMS_PER_PAGE)}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. ABA 2: CONTAS A RECEBER */}
      {activeTab === 'receber' && (
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                Contas a Receber — {MONTH_NAMES[selectedMonth - 1]}/{selectedYear}
              </h3>
              <p className="text-xs text-neutral-500">
                Medições contratuais, locações e receitas programadas com vencimento no mês selecionado
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar cliente, descrição, NF..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-7 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-52 sm:w-64"
                />
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    title="Limpar pesquisa"
                    className="absolute right-2 top-2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todos os Status</option>
                <option value="pendente">Pendentes</option>
                <option value="parcial">Parciais</option>
                <option value="pago">Recebidos / Liquidados</option>
                <option value="vencido">Vencidos</option>
              </select>

              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todas as Obras</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 font-semibold uppercase tracking-wider text-[11px] bg-neutral-50/50">
                  <th className="py-2.5 px-3">Vencimento</th>
                  <th className="py-2.5 px-3">Cliente / Contratante</th>
                  <th className="py-2.5 px-3">Descrição</th>
                  <th className="py-2.5 px-3">Obra Vinculada</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3 text-right">Valor</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {paginatedReceber.map((item) => {
                  const statusBadge = getFinancialStatusBadge(item.status);
                  const prj = projects.find(p => p.id === item.projectId);

                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-neutral-900">
                        {formatDateBR(item.dueDate)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-neutral-900">{item.entityName}</td>
                      <td className="py-3 px-3 text-neutral-700">
                        <p className="line-clamp-1">{item.description}</p>
                        {item.invoiceNumber && (
                          <span className="text-[10px] text-neutral-400 font-mono">{item.invoiceNumber}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-neutral-600">
                        {prj ? (
                          <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
                            <Building2 className="w-3 h-3 text-orange-600" />
                            {prj.name}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="py-3 px-3">
                        {item.originType === 'recorrente' || item.recurrenceId ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            <Repeat className="w-3 h-3" />
                            Recorrente
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
                            Avulso
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                        <div>{formatBRL(item.amount)}</div>
                        {item.status === 'parcial' && item.paidAmount !== undefined && (
                          <div className="text-[10px] font-normal text-amber-700 font-sans">
                            Recebido: {formatBRL(item.paidAmount)} | Saldo: {formatBRL(item.amount - item.paidAmount)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === 'cancelado' ? (
                            <span className="text-[11px] text-neutral-400 font-medium">Cancelado</span>
                          ) : item.status !== 'pago' ? (
                            canManage ? (
                              <button
                                onClick={() => handleDarBaixa(item)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs cursor-pointer"
                                title="Confirmar recebimento do valor"
                              >
                                Baixar
                              </button>
                            ) : (
                              <span className="text-[11px] text-amber-600 font-medium">Pendente</span>
                            )
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Recebido
                            </span>
                          )}
                          {canManage && item.status !== 'pago' && item.status !== 'cancelado' && (
                            <button
                              onClick={() => handleExcluirLancamento(item)}
                              className="p-1 text-neutral-400 hover:text-rose-600 rounded cursor-pointer"
                              title="Cancelar lançamento pendente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {monthlyReceber.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-neutral-500">
                      {hasActiveSearch || hasActiveDropdownFilter ? (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-neutral-700">
                            Nenhum lançamento encontrado para esta pesquisa no período selecionado.
                          </p>
                          {searchDiagnosticMessage && (
                            <p className="text-[11px] text-neutral-500 max-w-xl mx-auto">
                              {searchDiagnosticMessage}
                            </p>
                          )}
                          <div className="flex items-center justify-center gap-2 pt-1">
                            {hasActiveSearch && (
                              <button
                                type="button"
                                onClick={handleClearSearch}
                                className="px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar pesquisa
                              </button>
                            )}
                            {hasActiveDropdownFilter && (
                              <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="px-3 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar filtros
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span>
                          Nenhuma conta a receber com vencimento em {MONTH_NAMES[selectedMonth - 1]}/{selectedYear}.
                        </span>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {monthlyReceber.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between pt-3 border-t border-neutral-100 text-xs text-neutral-500">
              <span>
                Exibindo {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, monthlyReceber.length)} de {monthlyReceber.length} lançamentos
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="px-2 font-medium text-neutral-700">
                  Página {currentPage} de {Math.ceil(monthlyReceber.length / ITEMS_PER_PAGE)}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= Math.ceil(monthlyReceber.length / ITEMS_PER_PAGE)}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. ABA 3: CONTAS A PAGAR */}
      {activeTab === 'pagar' && (
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                Contas a Pagar — {MONTH_NAMES[selectedMonth - 1]}/{selectedYear}
              </h3>
              <p className="text-xs text-neutral-500">
                Compromissos operacionais, fornecedores, diesel, seguros e aluguéis com vencimento no mês
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar fornecedor, descrição, NF..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-7 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-52 sm:w-64"
                />
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    title="Limpar pesquisa"
                    className="absolute right-2 top-2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todos os Status</option>
                <option value="pendente">Pendentes</option>
                <option value="parcial">Parciais</option>
                <option value="pago">Pagos / Liquidados</option>
                <option value="vencido">Vencidos</option>
              </select>

              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
              >
                <option value="todos">Todas as Obras</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 font-semibold uppercase tracking-wider text-[11px] bg-neutral-50/50">
                  <th className="py-2.5 px-3">Vencimento</th>
                  <th className="py-2.5 px-3">Fornecedor / Favorecido</th>
                  <th className="py-2.5 px-3">Descrição</th>
                  <th className="py-2.5 px-3">Categoria</th>
                  <th className="py-2.5 px-3">Origem</th>
                  <th className="py-2.5 px-3 text-right">Valor</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {paginatedPagar.map((item) => {
                  const statusBadge = getFinancialStatusBadge(item.status);

                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-neutral-900">
                        {formatDateBR(item.dueDate)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-neutral-900">{item.entityName}</td>
                      <td className="py-3 px-3 text-neutral-700">
                        <p className="line-clamp-1">{item.description}</p>
                        {item.invoiceNumber && (
                          <span className="text-[10px] text-neutral-400 font-mono">{item.invoiceNumber}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-neutral-600">{getCategoryLabel(item.category)}</td>
                      <td className="py-3 px-3">
                        {item.originType === 'recorrente' || item.recurrenceId ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            <Repeat className="w-3 h-3" />
                            Recorrente
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
                            Avulso
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-neutral-900">
                        <div>{formatBRL(item.amount)}</div>
                        {item.status === 'parcial' && item.paidAmount !== undefined && (
                          <div className="text-[10px] font-normal text-amber-700 font-sans">
                            Pago: {formatBRL(item.paidAmount)} | Saldo: {formatBRL(item.amount - item.paidAmount)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === 'cancelado' ? (
                            <span className="text-[11px] text-neutral-400 font-medium">Cancelado</span>
                          ) : item.status !== 'pago' ? (
                            canManage ? (
                              <button
                                onClick={() => handleDarBaixa(item)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-xs cursor-pointer"
                                title="Registrar pagamento do título"
                              >
                                Pagar
                              </button>
                            ) : (
                              <span className="text-[11px] text-amber-600 font-medium">Pendente</span>
                            )
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Pago
                            </span>
                          )}
                          {canManage && item.status !== 'pago' && item.status !== 'cancelado' && (
                            <button
                              onClick={() => handleExcluirLancamento(item)}
                              className="p-1 text-neutral-400 hover:text-rose-600 rounded cursor-pointer"
                              title="Cancelar lançamento pendente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {monthlyPagar.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-neutral-500">
                      {hasActiveSearch || hasActiveDropdownFilter ? (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-neutral-700">
                            Nenhum lançamento encontrado para esta pesquisa no período selecionado.
                          </p>
                          {searchDiagnosticMessage && (
                            <p className="text-[11px] text-neutral-500 max-w-xl mx-auto">
                              {searchDiagnosticMessage}
                            </p>
                          )}
                          <div className="flex items-center justify-center gap-2 pt-1">
                            {hasActiveSearch && (
                              <button
                                type="button"
                                onClick={handleClearSearch}
                                className="px-3 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar pesquisa
                              </button>
                            )}
                            {hasActiveDropdownFilter && (
                              <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="px-3 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Limpar filtros
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span>
                          Nenhuma conta a pagar com vencimento em {MONTH_NAMES[selectedMonth - 1]}/{selectedYear}.
                        </span>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {monthlyPagar.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-between pt-3 border-t border-neutral-100 text-xs text-neutral-500">
              <span>
                Exibindo {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, monthlyPagar.length)} de {monthlyPagar.length} lançamentos
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Anterior
                </button>
                <span className="px-2 font-medium text-neutral-700">
                  Página {currentPage} de {Math.ceil(monthlyPagar.length / ITEMS_PER_PAGE)}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= Math.ceil(monthlyPagar.length / ITEMS_PER_PAGE)}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 cursor-pointer"
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. ABA 4: RECORRÊNCIAS (SUBSTITUINDO DESPESAS RECORRENTES) */}
      {activeTab === 'recorrencias' && (
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-neutral-100">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">
                Regras e Automação de Recorrências
              </h3>
              <p className="text-xs text-neutral-500">
                Geração automática mensal de contas a pagar e receber para cada competência ativa
              </p>
            </div>

            {/* Subabas internas: Despesas Recorrentes vs Receitas Recorrentes */}
            <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl relative">
              <button
                onClick={() => setRecurrenceSubTab('despesas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer relative ${
                  recurrenceSubTab === 'despesas'
                    ? 'text-rose-700'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {recurrenceSubTab === 'despesas' && (
                  <motion.div
                    layoutId="finance-recurrence-subtab"
                    className="absolute inset-0 bg-white rounded-lg shadow-xs"
                    transition={tabIndicatorTransition}
                  />
                )}
                <span className="relative z-10">Despesas Recorrentes ({despesasRecorrentes.length})</span>
              </button>
              <button
                onClick={() => setRecurrenceSubTab('receitas')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer relative ${
                  recurrenceSubTab === 'receitas'
                    ? 'text-emerald-700'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {recurrenceSubTab === 'receitas' && (
                  <motion.div
                    layoutId="finance-recurrence-subtab"
                    className="absolute inset-0 bg-white rounded-lg shadow-xs"
                    transition={tabIndicatorTransition}
                  />
                )}
                <span className="relative z-10">Receitas Recorrentes ({receitasRecorrentes.length})</span>
              </button>
            </div>
          </div>

          {/* Subaba: Despesas Recorrentes */}
          {recurrenceSubTab === 'despesas' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {despesasRecorrentes.map((rec) => {
                  const isActive = rec.status === 'ativa';
                  // Procura o lançamento desta recorrência no mês selecionado
                  const currentMonthEntry = financialEntries.find(
                    e => e.recurrenceId === rec.id && isInSelectedMonth(e.dueDate)
                  );

                  return (
                    <div 
                      key={rec.id} 
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        isActive ? 'border-neutral-200/90 bg-white hover:border-neutral-300' : 'border-neutral-200/50 bg-neutral-50/50 opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded flex items-center gap-1 border border-rose-100">
                            <Repeat className="w-3 h-3" />
                            Dia {rec.dueDay} de cada mês
                          </span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-neutral-100 text-neutral-500 border-neutral-200'
                          }`}>
                            {isActive ? 'Ativa' : 'Inativa'}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-neutral-900">{rec.entityName}</h4>
                        <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">{rec.description}</p>
                        <p className="text-[11px] text-neutral-400 mt-1">Categoria: {getCategoryLabel(rec.category)}</p>

                        <div className="mt-3 pt-3 border-t border-neutral-100 text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Início da vigência:</span>
                            <span className="font-mono text-neutral-700">{formatDateBR(rec.startDate)}</span>
                          </div>
                          {rec.endDate && (
                            <div className="flex justify-between">
                              <span className="text-neutral-500">Término:</span>
                              <span className="font-mono text-neutral-700">{formatDateBR(rec.endDate)}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-neutral-500">Parcela {MONTH_NAMES[selectedMonth - 1]}:</span>
                            {currentMonthEntry ? (
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                currentMonthEntry.status === 'pago' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {currentMonthEntry.status === 'pago' ? 'Liquidada' : 'Gerada (Pendente)'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-neutral-400">Não aplicável</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 mt-3 border-t border-neutral-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-neutral-400 block">Valor Mensal</span>
                          <p className="text-base font-bold text-neutral-900 font-mono">{formatBRL(rec.amount)}</p>
                        </div>

                        {canManage && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openModal('editar_recorrencia', rec)}
                              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Editar Regra Recorrente"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleRecurrence(rec)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isActive ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={isActive ? 'Pausar regra temporariamente' : 'Ativar regra'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleExcluirRecorrencia(rec)}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Remover regra"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {despesasRecorrentes.length === 0 && (
                <div className="text-center py-12 text-neutral-400 text-xs">
                  Nenhuma despesa recorrente cadastrada. Clique em "+ Nova Regra Recorrente" para automatizar aluguéis, seguros e contratos fixos.
                </div>
              )}
            </div>
          )}

          {/* Subaba: Receitas Recorrentes */}
          {recurrenceSubTab === 'receitas' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {receitasRecorrentes.map((rec) => {
                  const isActive = rec.status === 'ativa';
                  const prj = projects.find(p => p.id === rec.projectId);
                  const currentMonthEntry = financialEntries.find(
                    e => e.recurrenceId === rec.id && isInSelectedMonth(e.dueDate)
                  );

                  return (
                    <div 
                      key={rec.id} 
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        isActive ? 'border-neutral-200/90 bg-white hover:border-neutral-300' : 'border-neutral-200/50 bg-neutral-50/50 opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1 border border-emerald-100">
                            <Repeat className="w-3 h-3" />
                            Dia {rec.dueDay} de cada mês
                          </span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-neutral-100 text-neutral-500 border-neutral-200'
                          }`}>
                            {isActive ? 'Ativa' : 'Inativa'}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-neutral-900">{rec.entityName}</h4>
                        <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">{rec.description}</p>
                        
                        {prj && (
                          <p className="text-[11px] text-orange-700 mt-1 flex items-center gap-1 font-medium">
                            <Building2 className="w-3 h-3" />
                            {prj.name}
                          </p>
                        )}

                        <div className="mt-3 pt-3 border-t border-neutral-100 text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">Início do contrato:</span>
                            <span className="font-mono text-neutral-700">{formatDateBR(rec.startDate)}</span>
                          </div>
                          {rec.endDate && (
                            <div className="flex justify-between">
                              <span className="text-neutral-500">Término:</span>
                              <span className="font-mono text-neutral-700">{formatDateBR(rec.endDate)}</span>
                            </div>
                          )}
                          <div className="flex justify-between items-center pt-1">
                            <span className="text-neutral-500">Parcela {MONTH_NAMES[selectedMonth - 1]}:</span>
                            {currentMonthEntry ? (
                              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                currentMonthEntry.status === 'pago' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {currentMonthEntry.status === 'pago' ? 'Recebida' : 'Gerada (Pendente)'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-neutral-400">Não aplicável</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 mt-3 border-t border-neutral-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-neutral-400 block">Faturamento Mensal</span>
                          <p className="text-base font-bold text-emerald-700 font-mono">{formatBRL(rec.amount)}</p>
                        </div>

                        {canManage && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openModal('editar_recorrencia', rec)}
                              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Editar Regra Recorrente"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleRecurrence(rec)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isActive ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={isActive ? 'Pausar regra temporariamente' : 'Ativar regra'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleExcluirRecorrencia(rec)}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Remover regra"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {receitasRecorrentes.length === 0 && (
                <div className="text-center py-12 text-neutral-400 text-xs">
                  Nenhuma receita recorrente cadastrada. Clique em "+ Nova Regra Recorrente" para automatizar contratos mensais de locação de equipamentos.
                </div>
              )}
            </div>
          )}
        </div>
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
