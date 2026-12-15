export const formatBRL = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value).replace(/\u00a0/g, ' ');
};

export const formatNumber = (value: number | undefined | null): string => {
  if (value === undefined || value === null || isNaN(value)) return '0';
  return new Intl.NumberFormat('pt-BR').format(value);
};

export const formatDateBR = (dateStr: string | undefined | null): string => {
  if (!dateStr) return '-';
  try {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day}/${month}/${year}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
};

export interface BadgeStyle {
  label: string;
  bg: string;
  dot?: string;
}

export const getMachineStatusBadge = (status: string): BadgeStyle => {
  switch (status) {
    case 'operando':
      return {
        label: 'Em Operação',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'disponivel':
      return {
        label: 'Disponível',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'manutencao':
      return {
        label: 'Em Manutenção',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'reservada':
      return {
        label: 'Reservada',
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        dot: 'bg-purple-500'
      };
    case 'nao_informado':
      return {
        label: 'Não Informado',
        bg: 'bg-neutral-100 text-neutral-700 border-neutral-300',
        dot: 'bg-neutral-400'
      };
    case 'inativa':
    default:
      return {
        label: 'Inativa',
        bg: 'bg-neutral-100 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
  }
};

export const getProjectStatusBadge = (status: string): BadgeStyle => {
  switch (status) {
    case 'planejamento':
    case 'planejado':
      return {
        label: 'Planejamento',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'em_andamento':
    case 'ativo':
      return {
        label: 'Em Andamento',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'pausada':
    case 'pausado':
      return {
        label: 'Pausada',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'concluida':
    case 'concluido':
      return {
        label: 'Concluída',
        bg: 'bg-slate-100 text-slate-700 border-slate-200',
        dot: 'bg-slate-500'
      };
    case 'cancelada':
    case 'cancelado':
      return {
        label: 'Cancelada',
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500'
      };
    default:
      return {
        label: status || 'Não informado',
        bg: 'bg-neutral-50 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
  }
};

export const getFinancialStatusBadge = (status: string): BadgeStyle => {
  switch (status) {
    case 'pago':
      return {
        label: 'Pago / Liquidado',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'pendente':
      return {
        label: 'Pendente',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'vencido':
      return {
        label: 'Vencido',
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500'
      };
    case 'parcial':
      return {
        label: 'Parcial',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'cancelado':
      return {
        label: 'Cancelado',
        bg: 'bg-neutral-100 text-neutral-600 border-neutral-300',
        dot: 'bg-neutral-400'
      };
    default:
      return {
        label: status,
        bg: 'bg-neutral-50 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
  }
};

export const getMaintenanceTypeBadge = (type: string): BadgeStyle => {
  switch (type) {
    case 'preventiva':
      return {
        label: 'Preventiva (Revisão)',
        bg: 'bg-blue-50 text-blue-700 border-blue-200'
      };
    case 'corretiva':
      return {
        label: 'Corretiva (Reparo)',
        bg: 'bg-rose-50 text-rose-700 border-rose-200'
      };
    case 'preditiva':
      return {
        label: 'Preditiva (Análise)',
        bg: 'bg-purple-50 text-purple-700 border-purple-200'
      };
    case 'pneus_esteiras':
      return {
        label: 'Pneus / Rodante',
        bg: 'bg-amber-50 text-amber-700 border-amber-200'
      };
    default:
      return {
        label: type,
        bg: 'bg-neutral-100 text-neutral-700 border-neutral-200'
      };
  }
};

export const getMaintenanceStatusBadge = (status: string): BadgeStyle => {
  switch (status) {
    case 'concluida':
      return {
        label: 'Concluída',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'em_andamento':
      return {
        label: 'Em Andamento',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'programada':
      return {
        label: 'Programada',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'cancelada':
      return {
        label: 'Cancelada',
        bg: 'bg-neutral-100 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
    default:
      return {
        label: status,
        bg: 'bg-neutral-50 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
  }
};

export const getCategoryLabel = (cat: string): string => {
  const map: Record<string, string> = {
    locacao: 'Locação de Equipamentos',
    servico_operacao: 'Serviço com Operador',
    combustivel: 'Combustível & Lubrificantes',
    manutencao: 'Manutenção & Revisões',
    folha: 'Folha de Pagamento & Encargos',
    pecas: 'Peças & Desgaste',
    transporte: 'Mobilização & Prancha',
    administrativo: 'Administrativo & Galpão',
    impostos: 'Impostos & Tributos',
    seguros: 'Seguros & Proteção Patrimonial',
    outros: 'Outras Despesas'
  };
  return map[cat] || cat;
};

export const getTeamStatusBadge = (status: string): BadgeStyle => {
  switch (status?.toLowerCase()) {
    case 'ativo':
      return {
        label: 'Ativo',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'em_projeto':
      return {
        label: 'Alocado em Obra',
        bg: 'bg-blue-50 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'disponivel':
      return {
        label: 'Disponível',
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
    case 'ferias':
      return {
        label: 'Em Férias',
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        dot: 'bg-purple-500'
      };
    case 'afastado':
      return {
        label: 'Afastado',
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'inativo':
    default:
      return {
        label: status || 'Inativo',
        bg: 'bg-neutral-100 text-neutral-600 border-neutral-200',
        dot: 'bg-neutral-400'
      };
  }
};
