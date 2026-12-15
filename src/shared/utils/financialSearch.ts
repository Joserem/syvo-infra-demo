import { FinancialEntry, Machine, Project } from '@/shared/types';
import { getCategoryLabel } from '@/shared/utils/formatters';

/**
 * Normaliza texto para comparação de busca:
 * - Remove acentuação (NFD)
 * - Converte para minúsculas
 * - Remove espaços nas extremidades e colapsa espaços múltiplos internos
 */
export function normalizeSearchText(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Verifica se um lançamento financeiro corresponde ao termo pesquisado,
 * avaliando cliente/fornecedor/favorecido/razão social, descrição, categoria,
 * código/referência, número de documento (NF), observações e vínculos de obra/máquina.
 */
export function matchesFinancialEntrySearch(
  entry: FinancialEntry,
  rawQuery: string,
  projects?: Project[],
  machines?: Machine[]
): boolean {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return true;

  const linkedProject = entry.projectId && projects
    ? projects.find(p => p.id === entry.projectId)
    : undefined;

  const linkedMachine = entry.machineId && machines
    ? machines.find(m => m.id === entry.machineId)
    : undefined;

  const searchableParts = [
    entry.entityName,
    entry.description,
    entry.category,
    getCategoryLabel(entry.category),
    entry.code,
    entry.invoiceNumber,
    entry.notes,
    entry.projectName,
    entry.projectCode,
    linkedProject?.name,
    linkedProject?.code,
    linkedProject?.client,
    linkedProject?.clientName,
    entry.machineName,
    entry.machineCode,
    linkedMachine?.name,
    linkedMachine?.code,
    entry.maintenanceCode,
  ];

  const haystack = searchableParts
    .map(part => normalizeSearchText(part))
    .filter(Boolean)
    .join(' ');

  if (!haystack) return false;

  if (haystack.includes(normalizedQuery)) {
    return true;
  }

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length > 1) {
    return tokens.every(token => haystack.includes(token));
  }

  return false;
}

/**
 * Verifica se a data informada (YYYY-MM-DD ou ISO) pertence ao ano e mês de referência.
 */
export function isDateInYearMonth(dateStr: string | undefined | null, year: number, month: number): boolean {
  if (!dateStr) return false;
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-');
  if (parts.length >= 2) {
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    return y === year && m === month;
  }
  return false;
}

/**
 * Regra unificada de elegibilidade de período mensal para lançamentos financeiros:
 * - Na aba Movimentações / Fluxo de Caixa: elegível quando o vencimento (dueDate) OU a liquidação (paymentDate) ocorre no mês selecionado (alinhado com a query SQL da API Go).
 * - Nas abas Contas a Receber e Contas a Pagar: elegível quando o vencimento (dueDate) ocorre no mês selecionado.
 */
export function isEntryInSelectedPeriod(
  entry: FinancialEntry,
  year: number,
  month: number,
  mode: 'movimentacoes' | 'vencimento' = 'movimentacoes'
): boolean {
  const dueMatches = isDateInYearMonth(entry.dueDate, year, month);
  if (mode === 'vencimento') {
    return dueMatches;
  }
  const paymentMatches = Boolean(entry.paymentDate) && isDateInYearMonth(entry.paymentDate, year, month);
  return dueMatches || paymentMatches;
}

