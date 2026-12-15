/**
 * Utilitários de cálculo de competência e datas para o módulo financeiro
 */

/**
 * Obtém a chave de competência YYYY-MM a partir de ano e mês (1 a 12)
 */
export const getCompetenceKey = (year: number, month: number): string => {
  return `${year}-${String(month).padStart(2, '0')}`;
};

/**
 * Retorna o último dia válido de um determinado mês e ano
 * Trata anos bissextos e meses com 28, 29, 30 e 31 dias
 */
export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month, 0).getDate();
};

/**
 * Calcula a data de vencimento válida (YYYY-MM-DD) respeitando o limite de dias do mês
 */
export const calculateValidDueDate = (year: number, month: number, dueDay: number): string => {
  const maxDays = getDaysInMonth(year, month);
  const validDay = Math.min(Math.max(1, dueDay), maxDays);
  return `${year}-${String(month).padStart(2, '0')}-${String(validDay).padStart(2, '0')}`;
};
