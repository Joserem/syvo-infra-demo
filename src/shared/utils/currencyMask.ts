/**
 * Utilitários para Máscara e Formatação Monetária Brasileira (BRL)
 * Sistema de Gestão Empresarial GB Locações
 */

/**
 * Formata um número para o padrão monetário brasileiro R$ 0.000,00
 */
export const formatBRL = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return 'R$ 0,00';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(value)
    .replace(/\u00a0/g, ' ');
};

/**
 * Converte um valor numérico para a representação inicial no input monetário.
 * Se nulo, indefinido ou <= 0 (quando opcional vazio), retorna string vazia.
 */
export const formatNumberToCurrencyInput = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) {
    return '';
  }
  return formatBRL(value);
};

/**
 * Formata uma sequência de dígitos digitados pelo usuário (máscara sequencial de centavos)
 * Ex: '1' -> R$ 0,01 | '16' -> R$ 0,16 | '16000000' -> R$ 160.000,00
 */
export const formatCurrencyDigits = (
  digitsStr: string
): { formatted: string; rawNumber: number | undefined } => {
  const digitsOnly = digitsStr.replace(/\D/g, '');
  if (!digitsOnly) {
    return { formatted: '', rawNumber: undefined };
  }

  // Remove zeros à esquerda
  const cleanDigits = digitsOnly.replace(/^0+/, '');
  if (!cleanDigits) {
    return { formatted: '', rawNumber: undefined };
  }

  // Limite de segurança de 13 dígitos para respeitar NUMERIC(15,2) do PostgreSQL (até 99 bilhões de R$)
  const capped = cleanDigits.slice(0, 13);
  const cents = parseInt(capped, 10);
  if (isNaN(cents) || cents === 0) {
    return { formatted: '', rawNumber: undefined };
  }

  const rawNumber = cents / 100;
  return {
    formatted: formatBRL(rawNumber),
    rawNumber,
  };
};

/**
 * Interpreta com segurança valores colados pelo usuário (Ctrl+V / Cmd+V).
 * Suporta formatos:
 * - "160000" (inteiro puro em reais -> 160000)
 * - "160.000,00" ou "R$ 160.000,00" (formato brasileiro com milhar e centavos)
 * - "160000,50" (reais e centavos com vírgula)
 * - "160000.00" (formato internacional com ponto decimal)
 */
export const parsePastedCurrency = (text: string): number | undefined => {
  const clean = text.trim();
  if (!clean) return undefined;

  // Caso 1: Apenas dígitos sem nenhum separador (ex: '160000') -> Trata como valor inteiro em Reais
  if (/^\d+$/.test(clean)) {
    const num = parseInt(clean, 10);
    return isNaN(num) ? undefined : num;
  }

  // Caso 2: Formato com vírgula decimal brasileira (ex: '160.000,00', 'R$ 160.000,00' ou '160,50')
  if (clean.includes(',')) {
    const parts = clean.split(',');
    const intPart = parts[0].replace(/\D/g, '') || '0';
    const decPart = (parts[1] || '').replace(/\D/g, '').slice(0, 2).padEnd(2, '0');
    const num = parseFloat(`${intPart}.${decPart}`);
    return isNaN(num) ? undefined : num;
  }

  // Caso 3: Formato com ponto decimal único (ex: '160000.00' ou '160000.5')
  if (clean.includes('.')) {
    const parts = clean.split('.');
    if (parts.length === 2 && parts[1].length <= 2) {
      const intPart = parts[0].replace(/\D/g, '') || '0';
      const decPart = parts[1].replace(/\D/g, '').slice(0, 2).padEnd(2, '0');
      const num = parseFloat(`${intPart}.${decPart}`);
      return isNaN(num) ? undefined : num;
    }
  }

  // Caso 4: Fallback removendo não-dígitos e interpretando como centavos
  const digits = clean.replace(/\D/g, '');
  if (!digits) return undefined;
  const num = parseInt(digits, 10) / 100;
  return isNaN(num) ? undefined : num;
};
