import { FinancialEntry } from '../types';
import { DailyEvolutionPointDTO } from '../services/api/dashboardApi';

export const BUSINESS_TIMEZONE = 'America/Fortaleza';

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
] as const;

export const MONTH_SHORT_NAMES = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
] as const;

export interface FortalezaDateParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  competence: string; // "YYYY-MM"
  isoDate: string;    // "YYYY-MM-DD"
}

/**
 * Extrai ano, mês e dia considerando estritamente o fuso horário America/Fortaleza.
 */
export function getFortalezaDateParts(refDate: Date = new Date()): FortalezaDateParts {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const parts = formatter.formatToParts(refDate);
  let year = refDate.getFullYear();
  let month = refDate.getMonth() + 1;
  let day = refDate.getDate();

  for (const part of parts) {
    if (part.type === 'year') year = parseInt(part.value, 10);
    else if (part.type === 'month') month = parseInt(part.value, 10);
    else if (part.type === 'day') day = parseInt(part.value, 10);
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    year,
    month,
    day,
    competence: `${year}-${mm}`,
    isoDate: `${year}-${mm}-${dd}`
  };
}

/**
 * Retorna o mês e ano imediatamente anteriores à referência informada.
 */
export function getPreviousMonthParts(year: number, month: number): { year: number; month: number; competence: string } {
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return {
    year: prevYear,
    month: prevMonth,
    competence: `${prevYear}-${String(prevMonth).padStart(2, '0')}`
  };
}

/**
 * Retorna o mês e ano imediatamente seguintes à referência informada.
 */
export function getNextMonthParts(year: number, month: number): { year: number; month: number; competence: string } {
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    year: nextYear,
    month: nextMonth,
    competence: `${nextYear}-${String(nextMonth).padStart(2, '0')}`
  };
}

/**
 * Formata mês e ano por extenso (ex: "Novembro/2026").
 */
export function formatMonthYearBR(year: number, month: number): string {
  const idx = Math.max(0, Math.min(11, month - 1));
  return `${MONTH_NAMES[idx]}/${year}`;
}

/**
 * Formata mês e ano abreviados (ex: "Nov/2026").
 */
export function formatMonthYearShortBR(year: number, month: number): string {
  const idx = Math.max(0, Math.min(11, month - 1));
  return `${MONTH_SHORT_NAMES[idx]}/${year}`;
}

/**
 * Verifica se o filtro corresponde a uma competência mensal específica "YYYY-MM".
 */
export function isSpecificCompetence(period: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(period.trim());
}

/**
 * Constrói lista de competências históricas ("YYYY-MM") para navegação direta no seletor.
 */
export function buildHistoricalCompetences(
  calendarRef: FortalezaDateParts,
  extraCompetences: string[] = [],
  monthsBack: number = 12
): Array<{ value: string; label: string; year: number; month: number }> {
  const competenceSet = new Set<string>();

  let y = calendarRef.year;
  let m = calendarRef.month;
  for (let i = 0; i < monthsBack; i++) {
    competenceSet.add(`${y}-${String(m).padStart(2, '0')}`);
    const prev = getPreviousMonthParts(y, m);
    y = prev.year;
    m = prev.month;
  }

  for (const comp of extraCompetences) {
    if (isSpecificCompetence(comp)) {
      competenceSet.add(comp.trim());
    }
  }

  return Array.from(competenceSet)
    .sort((a, b) => b.localeCompare(a))
    .map(comp => {
      const [yStr, mStr] = comp.split('-');
      const yr = parseInt(yStr, 10);
      const mo = parseInt(mStr, 10);
      return {
        value: comp,
        label: formatMonthYearBR(yr, mo),
        year: yr,
        month: mo
      };
    });
}

function getLastDayOfMonthISO(year: number, month: number): string {
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function addDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yr = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const da = String(dt.getUTCDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

export interface DashboardPeriodMeta {
  curStartISO: string;
  curEndISO: string;
  prevStartISO: string;
  prevEndISO: string;
  hasPrev: boolean;
  shortLabel: string;
  fullLabel: string;
  comparisonSuffix: string;
  targetYear?: number;
  targetMonth?: number;
}

/**
 * Resolve metadados e limites de datas para qualquer filtro do Dashboard.
 */
export function resolveDashboardPeriodMeta(
  periodFilter: string,
  calendarRef: FortalezaDateParts
): DashboardPeriodMeta {
  const clean = (periodFilter || 'este_mes').trim().toLowerCase();

  if (clean === 'mes_anterior') {
    const prev = getPreviousMonthParts(calendarRef.year, calendarRef.month);
    const twoMonthsAgo = getPreviousMonthParts(prev.year, prev.month);
    return {
      curStartISO: `${prev.competence}-01`,
      curEndISO: getLastDayOfMonthISO(prev.year, prev.month),
      prevStartISO: `${twoMonthsAgo.competence}-01`,
      prevEndISO: getLastDayOfMonthISO(twoMonthsAgo.year, twoMonthsAgo.month),
      hasPrev: true,
      shortLabel: formatMonthYearShortBR(prev.year, prev.month),
      fullLabel: formatMonthYearBR(prev.year, prev.month),
      comparisonSuffix: 'vs. mês anterior',
      targetYear: prev.year,
      targetMonth: prev.month
    };
  }

  if (clean === '30dias') {
    const curEndISO = calendarRef.isoDate;
    const curStartISO = addDaysISO(curEndISO, -30);
    const prevEndISO = addDaysISO(curStartISO, -1);
    const prevStartISO = addDaysISO(curStartISO, -30);
    return {
      curStartISO,
      curEndISO,
      prevStartISO,
      prevEndISO,
      hasPrev: true,
      shortLabel: 'Últimos 30 dias',
      fullLabel: 'Últimos 30 dias',
      comparisonSuffix: 'vs. 30 dias ant.'
    };
  }

  if (clean === 'ano_atual') {
    const yr = calendarRef.year;
    return {
      curStartISO: `${yr}-01-01`,
      curEndISO: `${yr}-12-31`,
      prevStartISO: `${yr - 1}-01-01`,
      prevEndISO: `${yr - 1}-12-31`,
      hasPrev: true,
      shortLabel: `Ano ${yr}`,
      fullLabel: `Ano de ${yr}`,
      comparisonSuffix: 'vs. ano anterior',
      targetYear: yr
    };
  }

  if (clean === 'todos') {
    return {
      curStartISO: '2000-01-01',
      curEndISO: '2100-01-01',
      prevStartISO: '',
      prevEndISO: '',
      hasPrev: false,
      shortLabel: 'Todo o período',
      fullLabel: 'Todo o período',
      comparisonSuffix: ''
    };
  }

  if (isSpecificCompetence(clean)) {
    const [yStr, mStr] = clean.split('-');
    const yr = parseInt(yStr, 10);
    const mo = parseInt(mStr, 10);
    const prev = getPreviousMonthParts(yr, mo);
    return {
      curStartISO: `${clean}-01`,
      curEndISO: getLastDayOfMonthISO(yr, mo),
      prevStartISO: `${prev.competence}-01`,
      prevEndISO: getLastDayOfMonthISO(prev.year, prev.month),
      hasPrev: true,
      shortLabel: formatMonthYearShortBR(yr, mo),
      fullLabel: formatMonthYearBR(yr, mo),
      comparisonSuffix: 'vs. mês anterior',
      targetYear: yr,
      targetMonth: mo
    };
  }

  // Padrão: "este_mes"
  const prev = getPreviousMonthParts(calendarRef.year, calendarRef.month);
  return {
    curStartISO: `${calendarRef.competence}-01`,
    curEndISO: getLastDayOfMonthISO(calendarRef.year, calendarRef.month),
    prevStartISO: `${prev.competence}-01`,
    prevEndISO: getLastDayOfMonthISO(prev.year, prev.month),
    hasPrev: true,
    shortLabel: formatMonthYearShortBR(calendarRef.year, calendarRef.month),
    fullLabel: formatMonthYearBR(calendarRef.year, calendarRef.month),
    comparisonSuffix: 'vs. mês anterior',
    targetYear: calendarRef.year,
    targetMonth: calendarRef.month
  };
}

/**
 * Reconcilia o filtro ativo quando ocorre virada de mês no calendário (ex: 30/11 -> 01/12 ou 31/12 -> 01/01).
 * - Se o usuário está em "este_mes", permanece em "este_mes" (avançando automaticamente para o novo mês vigente).
 * - Se o usuário escolheu "mes_anterior" ou um mês histórico "YYYY-MM", preserva o mês histórico exato que estava sendo consultado.
 */
export function reconcilePeriodOnMonthRollover(
  currentFilter: string,
  prevCalendarRef: FortalezaDateParts,
  nextCalendarRef: FortalezaDateParts
): { nextFilter: string; changedMonth: boolean } {
  const changedMonth =
    prevCalendarRef.year !== nextCalendarRef.year ||
    prevCalendarRef.month !== nextCalendarRef.month;

  if (!changedMonth) {
    return { nextFilter: currentFilter, changedMonth: false };
  }

  if (currentFilter === 'mes_anterior') {
    const pinnedHistorical = getPreviousMonthParts(prevCalendarRef.year, prevCalendarRef.month);
    return { nextFilter: pinnedHistorical.competence, changedMonth: true };
  }

  return { nextFilter: currentFilter, changedMonth: true };
}

export interface GrowthComputation {
  growth: number;
  hasBase: boolean;
  formatted: string;
  direction: 'up' | 'down' | 'neutral';
}

/**
 * Calcula e formata a variação percentual real entre dois períodos.
 * Quando previous <= 0, retorna hasBase=false para não exibir crescimento artificial de 0% ou divisão por zero.
 */
export function calculateFinancialGrowth(current: number, previous: number): GrowthComputation {
  if (previous <= 0) {
    return {
      growth: 0,
      hasBase: false,
      formatted: '0,0%',
      direction: 'neutral'
    };
  }

  const pct = Math.round(((current - previous) / previous) * 1000) / 10;
  const sign = pct > 0 ? '+' : '';
  const formatted = `${sign}${pct.toFixed(1).replace('.', ',')}%`;
  const direction = pct > 0 ? 'up' : pct < 0 ? 'down' : 'neutral';

  return {
    growth: pct,
    hasBase: true,
    formatted,
    direction
  };
}

/**
 * Calcula indicadores financeiros e evolução diária localmente a partir de lançamentos reais
 * (utilizado como fallback síncrono enquanto a resposta consolidada da API é carregada).
 */
export function computeLocalDashboardFinancials(
  entries: FinancialEntry[],
  periodFilter: string,
  calendarRef: FortalezaDateParts
) {
  const meta = resolveDashboardPeriodMeta(periodFilter, calendarRef);

  const isLiquidatedEntry = (f: FinancialEntry): boolean => {
    if (f.status === 'cancelado') return false;
    const paidVal = f.paidAmount ?? (f.status === 'pago' ? f.amount : 0);
    return (f.status === 'pago' || f.status === 'parcial') && paidVal > 0;
  };

  const getEffectivePaymentDate = (f: FinancialEntry): string => {
    const raw = f.paymentDate || f.dueDate || '';
    return raw.split('T')[0];
  };

  const getLiquidatedValue = (f: FinancialEntry): number => {
    return f.paidAmount ?? (f.status === 'pago' ? f.amount : 0);
  };

  let curRec = 0;
  let curDesp = 0;
  let prevRec = 0;
  let prevDesp = 0;

  const dailyMap = new Map<string, { receitas: number; despesas: number }>();

  for (const entry of entries) {
    if (!isLiquidatedEntry(entry)) continue;
    const payDate = getEffectivePaymentDate(entry);
    if (!payDate) continue;

    const val = getLiquidatedValue(entry);

    if (payDate >= meta.curStartISO && payDate <= meta.curEndISO) {
      if (entry.type === 'receita') curRec += val;
      else if (entry.type === 'despesa') curDesp += val;

      const currentDay = dailyMap.get(payDate) || { receitas: 0, despesas: 0 };
      if (entry.type === 'receita') currentDay.receitas += val;
      else if (entry.type === 'despesa') currentDay.despesas += val;
      dailyMap.set(payDate, currentDay);
    } else if (meta.hasPrev && payDate >= meta.prevStartISO && payDate <= meta.prevEndISO) {
      if (entry.type === 'receita') prevRec += val;
      else if (entry.type === 'despesa') prevDesp += val;
    }
  }

  const recGrowth = meta.hasPrev
    ? calculateFinancialGrowth(curRec, prevRec)
    : { growth: 0, hasBase: false, formatted: '0,0%', direction: 'neutral' as const };
  const despGrowth = meta.hasPrev
    ? calculateFinancialGrowth(curDesp, prevDesp)
    : { growth: 0, hasBase: false, formatted: '0,0%', direction: 'neutral' as const };

  const dailyEvolution: DailyEvolutionPointDTO[] = Array.from(dailyMap.entries())
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([isoDate, totals]) => {
      const [, mm, dd] = isoDate.split('-');
      const receitas = Math.round(totals.receitas * 100) / 100;
      const despesas = Math.round(totals.despesas * 100) / 100;
      return {
        periodo: `${dd}/${mm}`,
        receitas,
        despesas,
        resultado: Math.round((receitas - despesas) * 100) / 100
      };
    });

  return {
    receitas: Math.round(curRec * 100) / 100,
    despesas: Math.round(curDesp * 100) / 100,
    resultadoLiquido: Math.round((curRec - curDesp) * 100) / 100,
    prevReceitas: Math.round(prevRec * 100) / 100,
    prevDespesas: Math.round(prevDesp * 100) / 100,
    receitasGrowth: recGrowth.formatted,
    receitasDirection: recGrowth.direction,
    hasReceitasPrevBase: recGrowth.hasBase,
    despesasGrowth: despGrowth.formatted,
    despesasDirection: despGrowth.direction,
    hasDespesasPrevBase: despGrowth.hasBase,
    hasPreviousData: recGrowth.hasBase || despGrowth.hasBase,
    dailyEvolution
  };
}

