import { apiClient, ApiResponse } from './apiClient';

export interface DashboardFinancialSummaryDTO {
  receitasRealizadas: number;
  despesasPagas: number;
  resultadoLiquido: number;
  prevReceitasRealizadas?: number;
  prevDespesasPagas?: number;
  receitasGrowth: number;
  despesasGrowth: number;
  hasPreviousData: boolean;
  hasReceitasPrevBase?: boolean;
  hasDespesasPrevBase?: boolean;
}

export interface DashboardOperationsSummaryDTO {
  totalProjects: number;
  activeProjects: number;
  projectPct: number;
  totalMachines: number;
  operatingMachines: number;
  machinePct: number;
}

export interface FleetAvailabilityItemDTO {
  name: string;
  value: number;
  color: string;
}

export interface FleetAvailabilitySummaryDTO {
  total: number;
  operating: number;
  available: number;
  maintenance: number;
  reserved: number;
  inactive: number;
  operatingPct: number;
  data: FleetAvailabilityItemDTO[];
}

export interface DailyEvolutionPointDTO {
  periodo: string; // "DD/MM"
  receitas: number;
  despesas: number;
  resultado: number;
}

export interface RecentMaintenanceItemDTO {
  id: string;
  code: string;
  date: string;
  machineName: string;
  type: string;
  status: string;
}

export interface RecentActivityItemDTO {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  timestamp: string;
  value?: number;
  valueColor?: string;
}

export interface DashboardOverviewResponseDTO {
  period: string;
  referenceMonth?: string;
  financial: DashboardFinancialSummaryDTO;
  operations: DashboardOperationsSummaryDTO;
  fleetAvailability: FleetAvailabilitySummaryDTO;
  dailyEvolution: DailyEvolutionPointDTO[];
  recentMaintenances: RecentMaintenanceItemDTO[];
  recentActivities: RecentActivityItemDTO[];
}

export interface ProjectProfitabilityItemDTO {
  id: string;
  code: string;
  name: string;
  client: string;
  status: string;
  contractValue: number;
  recognizedRevenue: number;
  linkedCosts: number;
  netResult: number;
  marginPct: number;
  shortName: string;
}

export interface ProjectsProfitabilityResponseDTO {
  list: ProjectProfitabilityItemDTO[];
  totalContract: number;
  totalRevenue: number;
  totalCost: number;
  totalResult: number;
  averageMarginPct: number;
  count: number;
}

export const dashboardApi = {
  /**
   * Obtém a visão geral do Dashboard com filtros reais de período
   */
  async getOverview(period: string = 'este_mes'): Promise<ApiResponse<DashboardOverviewResponseDTO>> {
    return apiClient.get<ApiResponse<DashboardOverviewResponseDTO>>(`/dashboard/overview?period=${encodeURIComponent(period)}`);
  },

  /**
   * Obtém o demonstrativo comparativo de rentabilidade por obra
   */
  async getProjectsProfitability(year?: number, month?: number): Promise<ApiResponse<ProjectsProfitabilityResponseDTO>> {
    const params = new URLSearchParams();
    if (year !== undefined && year > 0) params.append('year', String(year));
    if (month !== undefined && month > 0) params.append('month', String(month));
    const qs = params.toString();
    return apiClient.get<ApiResponse<ProjectsProfitabilityResponseDTO>>(`/dashboard/projects-profitability${qs ? `?${qs}` : ''}`);
  }
};

export default dashboardApi;
