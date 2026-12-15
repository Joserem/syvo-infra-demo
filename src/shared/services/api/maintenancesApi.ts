import { apiClient, ApiResponse } from './apiClient';

export type MaintenanceType = 'preventiva' | 'corretiva';
export type MaintenanceStatus = 'pendente' | 'em_andamento' | 'concluida' | 'cancelada';

export interface MachineMaintenanceDTO {
  id: string;
  machineId: string;
  maintenanceCode: string;
  maintenanceType: MaintenanceType;
  status: MaintenanceStatus;
  title: string;
  description: string;
  problemDescription?: string;
  serviceDescription?: string;
  workshopName: string;
  responsibleName: string;
  scheduledDate: string;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string;
  requiresMachineStop: boolean;
  projectId?: string | null;
  partsDescription?: string;
  partsCost: number;
  laborCost: number;
  totalCost: number;
  receiptFileUrl?: string | null;
  notes?: string;
  createdBy: string;
  completedBy?: string | null;
  cancelledBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MachineMaintenanceDetailDTO extends MachineMaintenanceDTO {
  machineCode: string;
  machineName: string;
  machineType: string;
  projectCode?: string | null;
  projectName?: string | null;
  createdByName?: string;
  completedByName?: string | null;
  cancelledByName?: string | null;
}

export interface MaintenanceSummaryDTO {
  machinesInMaintenance: number;
  ongoingMaintenances: number;
  inProgressCount?: number;
  completedMaintenances: number;
  completedCount?: number;
  totalPeriodCost: number;
}

export interface MachineCostSummaryDTO {
  machineId: string;
  code: string;
  name: string;
  category: string;
  preventiveCount: number;
  correctiveCount: number;
  totalPartsCost: number;
  totalLaborCost: number;
  totalCost: number;
  totalOsCount: number;
}

export interface MaintenanceFilterParams {
  machineId?: string;
  type?: string;
  status?: string;
  projectId?: string;
  period?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface MaintenancesListResponse {
  success: boolean;
  data: MachineMaintenanceDetailDTO[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface CreateMaintenancePayload {
  machineId: string;
  maintenanceType: MaintenanceType;
  title: string;
  description?: string;
  problemDescription?: string;
  serviceDescription?: string;
  workshopName?: string;
  responsibleName?: string;
  scheduledDate: string; // YYYY-MM-DD
  status?: MaintenanceStatus;
  requiresMachineStop?: boolean;
  projectId?: string;
  partsDescription?: string;
  partsCost?: number;
  laborCost?: number;
  totalCost?: number;
  notes?: string;
}

export interface UpdateMaintenancePayload {
  title?: string;
  description?: string;
  problemDescription?: string;
  serviceDescription?: string;
  workshopName?: string;
  responsibleName?: string;
  scheduledDate?: string;
  requiresMachineStop?: boolean;
  projectId?: string;
  partsDescription?: string;
  partsCost?: number;
  laborCost?: number;
  totalCost?: number;
  notes?: string;
}

export interface CompleteMaintenancePayload {
  serviceDescription: string;
  finalCost?: number;
  completedAt?: string;
  notes?: string;
}

export interface CancelMaintenancePayload {
  reason: string;
}

export const maintenancesApi = {
  /**
   * Consulta a lista de ordens de serviço com filtros avançados e paginação
   */
  async getMaintenances(params: MaintenanceFilterParams = {}): Promise<MaintenancesListResponse> {
    const query = new URLSearchParams();
    if (params.machineId && params.machineId !== 'todos') query.append('machineId', params.machineId);
    if (params.type && params.type !== 'todos') query.append('type', params.type);
    if (params.status && params.status !== 'todos') query.append('status', params.status);
    if (params.projectId && params.projectId !== 'todos') query.append('projectId', params.projectId);
    if (params.period && params.period !== 'todos') query.append('period', params.period);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.search?.trim()) query.append('search', params.search.trim());
    if (params.page) query.append('page', String(params.page));
    if (params.pageSize) query.append('pageSize', String(params.pageSize));

    const qs = query.toString();
    const endpoint = `/maintenances${qs ? `?${qs}` : ''}`;
    return apiClient.get<MaintenancesListResponse>(endpoint);
  },

  /**
   * Consulta os 4 indicadores consolidados do topo da tela de Controle de Manutenções
   */
  async getSummary(period = 'todos', startDate?: string, endDate?: string): Promise<ApiResponse<MaintenanceSummaryDTO>> {
    const query = new URLSearchParams();
    if (period && period !== 'todos') query.append('period', period);
    if (startDate) query.append('startDate', startDate);
    if (endDate) query.append('endDate', endDate);

    const qs = query.toString();
    const endpoint = `/maintenances/summary${qs ? `?${qs}` : ''}`;
    return apiClient.get<ApiResponse<MaintenanceSummaryDTO>>(endpoint);
  },

  /**
   * Consulta a consolidação de custos agrupada por equipamento
   */
  async getCostsByMachine(period = 'todos', startDate?: string, endDate?: string): Promise<ApiResponse<MachineCostSummaryDTO[]>> {
    const query = new URLSearchParams();
    if (period && period !== 'todos') query.append('period', period);
    if (startDate) query.append('startDate', startDate);
    if (endDate) query.append('endDate', endDate);

    const qs = query.toString();
    const endpoint = `/maintenances/costs-by-machine${qs ? `?${qs}` : ''}`;
    return apiClient.get<ApiResponse<MachineCostSummaryDTO[]>>(endpoint);
  },

  /**
   * Consulta uma ordem de serviço individual por UUID
   */
  async getById(id: string): Promise<ApiResponse<MachineMaintenanceDetailDTO>> {
    return apiClient.get<ApiResponse<MachineMaintenanceDetailDTO>>(`/maintenances/${id}`);
  },

  /**
   * Registra uma nova ordem de serviço (o código OS é gerado atômica e exclusivamente no backend)
   */
  async createMaintenance(payload: CreateMaintenancePayload): Promise<ApiResponse<MachineMaintenanceDTO>> {
    return apiClient.post<ApiResponse<MachineMaintenanceDTO>, CreateMaintenancePayload>('/maintenances', payload);
  },

  /**
   * Atualiza dados permitidos de uma ordem de serviço em aberto
   */
  async updateMaintenance(id: string, payload: UpdateMaintenancePayload): Promise<ApiResponse<MachineMaintenanceDTO>> {
    return apiClient.put<ApiResponse<MachineMaintenanceDTO>, UpdateMaintenancePayload>(`/maintenances/${id}`, payload);
  },

  /**
   * Inicia a execução da manutenção (atualiza para 'em_andamento' e indisponibiliza a máquina se exigir parada)
   */
  async startMaintenance(id: string): Promise<ApiResponse<MachineMaintenanceDTO>> {
    return apiClient.post<ApiResponse<MachineMaintenanceDTO>>(`/maintenances/${id}/start`);
  },

  /**
   * Conclui a ordem de serviço, consolida custos e restaura a disponibilidade operacional da máquina
   */
  async completeMaintenance(id: string, payload: CompleteMaintenancePayload): Promise<ApiResponse<MachineMaintenanceDTO>> {
    return apiClient.post<ApiResponse<MachineMaintenanceDTO>, CompleteMaintenancePayload>(`/maintenances/${id}/complete`, payload);
  },

  /**
   * Cancela a ordem de serviço mediante justificativa obrigatória e reavalia bloqueio da máquina
   */
  async cancelMaintenance(id: string, payload: CancelMaintenancePayload): Promise<ApiResponse<MachineMaintenanceDTO>> {
    return apiClient.post<ApiResponse<MachineMaintenanceDTO>, CancelMaintenancePayload>(`/maintenances/${id}/cancel`, payload);
  },

  /**
   * Consulta o histórico completo de ordens de serviço de uma máquina específica
   */
  async getMachineMaintenances(machineId: string): Promise<ApiResponse<MachineMaintenanceDetailDTO[]>> {
    return apiClient.get<ApiResponse<MachineMaintenanceDetailDTO[]>>(`/machines/${machineId}/maintenances`);
  }
};

export default maintenancesApi;
