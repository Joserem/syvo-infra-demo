import { apiClient, ApiResponse } from './apiClient';
import { FinancialEntry, FinancialRecurrence, FinancialCategory, PaymentMethod } from '@/shared/types';

export interface FinancialSummaryDTO {
  receitasRecebidas: number;
  despesasPagas: number;
  resultadoRealizado: number;
  aReceberPendente: number;
  aPagarPendente: number;
  saldoCaixaAcumulado: number;
}

export interface CategoryBreakdownDTO {
  category: string;
  type: 'receita' | 'despesa';
  totalAmount: number;
  count: number;
}

export interface MonthlyCashFlowPointDTO {
  date: string;
  income: number;
  expense: number;
  balance: number;
}

export interface FinancialReportsDTO {
  year: number;
  month: number;
  summary: FinancialSummaryDTO;
  categoriesBreakdown: CategoryBreakdownDTO[];
  dailyFlow: MonthlyCashFlowPointDTO[];
}

export interface CostCenterSummaryDTO {
  id: string;
  type: 'project' | 'machine' | 'general';
  code: string;
  name: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  entryCount: number;
}

export interface PaymentHistoryItemDTO {
  id: string;
  financialEntryId: string;
  amount: number;
  paymentDate: string;
  paymentMethod?: string;
  receiptUrl?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface FinancialEntryDTO {
  id: string;
  code: string;
  type: 'receita' | 'despesa';
  category: string;
  entityName: string;
  description: string;
  competencyDate: string;
  dueDate: string;
  paymentDate?: string | null;
  amount: number;
  paidAmount: number;
  status: 'pendente' | 'pago' | 'parcial' | 'vencido' | 'cancelado';
  paymentMethod?: string | null;
  invoiceNumber?: string;
  receiptDocUrl?: string | null;
  isRecurring: boolean;
  recurrenceId?: string | null;
  originType: 'manual' | 'recorrente';
  projectId?: string | null;
  machineId?: string | null;
  maintenanceId?: string | null;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  projectCode?: string;
  projectName?: string;
  machineCode?: string;
  machineName?: string;
  maintenanceCode?: string;
  createdByName?: string;
}

export interface FinancialRecurrenceDTO {
  id: string;
  code: string;
  type: 'receita' | 'despesa';
  entityName: string;
  description: string;
  category: string;
  amount: number;
  dueDay: number;
  startDate: string;
  endDate?: string | null;
  paymentMethod?: string | null;
  status: 'ativa' | 'inativa' | 'pausada' | 'cancelada';
  projectId?: string | null;
  machineId?: string | null;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialFilterParams {
  year?: number;
  month?: number;
  type?: string;
  status?: string;
  category?: string;
  projectId?: string;
  machineId?: string;
  maintenanceId?: string;
  originType?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface FinancialEntriesListResponse {
  success: boolean;
  data: FinancialEntryDTO[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface CreateFinancialEntryPayload {
  type: 'receita' | 'despesa';
  category: string;
  entityName: string;
  description: string;
  competencyDate: string;
  dueDate: string;
  amount: number;
  paymentMethod?: string;
  invoiceNumber?: string;
  projectId?: string;
  machineId?: string;
  maintenanceId?: string;
  isRecurring?: boolean;
  notes?: string;
  paidImmediately?: boolean;
  paymentDate?: string;
}

export interface UpdateFinancialEntryPayload {
  category?: string;
  entityName?: string;
  description?: string;
  competencyDate?: string;
  dueDate?: string;
  amount?: number;
  paymentMethod?: string;
  invoiceNumber?: string;
  receiptDocUrl?: string;
  projectId?: string;
  machineId?: string;
  maintenanceId?: string;
  status?: 'pendente' | 'pago' | 'parcial' | 'vencido' | 'cancelado';
  notes?: string;
}

export interface RegisterPaymentPayload {
  paidAmount: number;
  paymentDate?: string;
  paymentMethod?: string;
  notes?: string;
  receiptDocUrl?: string;
}

export interface CreateRecurrencePayload {
  type: 'receita' | 'despesa';
  entityName: string;
  description: string;
  category: string;
  amount: number;
  dueDay: number;
  startDate: string;
  endDate?: string;
  paymentMethod?: string;
  projectId?: string;
  machineId?: string;
  notes?: string;
}

export interface UpdateRecurrencePayload {
  entityName?: string;
  description?: string;
  category?: string;
  amount?: number;
  dueDay?: number;
  endDate?: string;
  paymentMethod?: string;
  projectId?: string;
  machineId?: string;
  status?: string;
  notes?: string;
  applyToFuture?: boolean;
}

export const financialApi = {
  // Lançamentos Financeiros
  async getEntries(params?: FinancialFilterParams): Promise<FinancialEntriesListResponse> {
    const q = new URLSearchParams();
    if (params) {
      if (params.year) q.append('year', String(params.year));
      if (params.month) q.append('month', String(params.month));
      if (params.type && params.type !== 'todos') q.append('type', params.type);
      if (params.status && params.status !== 'todos') q.append('status', params.status);
      if (params.category && params.category !== 'todos') q.append('category', params.category);
      if (params.projectId && params.projectId !== 'todos') q.append('projectId', params.projectId);
      if (params.machineId && params.machineId !== 'todos') q.append('machineId', params.machineId);
      if (params.maintenanceId) q.append('maintenanceId', params.maintenanceId);
      if (params.originType && params.originType !== 'todos') q.append('originType', params.originType);
      if (params.search) q.append('search', params.search);
      if (params.page) q.append('page', String(params.page));
      if (params.pageSize) q.append('pageSize', String(params.pageSize));
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return apiClient.get<FinancialEntriesListResponse>(`/financial/entries${queryStr}`);
  },

  async getEntryById(id: string): Promise<ApiResponse<FinancialEntryDTO>> {
    return apiClient.get<ApiResponse<FinancialEntryDTO>>(`/financial/entries/${id}`);
  },

  async createEntry(payload: CreateFinancialEntryPayload): Promise<ApiResponse<FinancialEntryDTO>> {
    return apiClient.post<ApiResponse<FinancialEntryDTO>>('/financial/entries', payload);
  },

  async updateEntry(id: string, payload: UpdateFinancialEntryPayload): Promise<ApiResponse<FinancialEntryDTO>> {
    return apiClient.put<ApiResponse<FinancialEntryDTO>>(`/financial/entries/${id}`, payload);
  },

  async cancelEntry(id: string, reason?: string): Promise<ApiResponse<{ message: string }>> {
    return apiClient.post<ApiResponse<{ message: string }>>(`/financial/entries/${id}/cancel`, {
      reason: reason || 'Cancelamento solicitado pelo usuário'
    });
  },

  async registerPayment(id: string, payload: RegisterPaymentPayload): Promise<ApiResponse<FinancialEntryDTO>> {
    return apiClient.post<ApiResponse<FinancialEntryDTO>>(`/financial/entries/${id}/payments`, payload);
  },

  async getPaymentHistory(id: string): Promise<ApiResponse<PaymentHistoryItemDTO[]>> {
    return apiClient.get<ApiResponse<PaymentHistoryItemDTO[]>>(`/financial/entries/${id}/payments`);
  },

  // Recorrências Mensais
  async getRecurrences(params?: { type?: string; status?: string }): Promise<ApiResponse<FinancialRecurrenceDTO[]>> {
    const q = new URLSearchParams();
    if (params?.type && params.type !== 'todos') q.append('type', params.type);
    if (params?.status && params.status !== 'todos') q.append('status', params.status);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return apiClient.get<ApiResponse<FinancialRecurrenceDTO[]>>(`/financial/recurrences${queryStr}`);
  },

  async getRecurrenceById(id: string): Promise<ApiResponse<FinancialRecurrenceDTO>> {
    return apiClient.get<ApiResponse<FinancialRecurrenceDTO>>(`/financial/recurrences/${id}`);
  },

  async createRecurrence(payload: CreateRecurrencePayload): Promise<ApiResponse<FinancialRecurrenceDTO>> {
    return apiClient.post<ApiResponse<FinancialRecurrenceDTO>>('/financial/recurrences', payload);
  },

  async updateRecurrence(id: string, payload: UpdateRecurrencePayload): Promise<ApiResponse<FinancialRecurrenceDTO>> {
    return apiClient.put<ApiResponse<FinancialRecurrenceDTO>>(`/financial/recurrences/${id}`, payload);
  },

  async updateRecurrenceStatus(id: string, status: 'ativa' | 'inativa' | 'pausada' | 'cancelada'): Promise<ApiResponse<{ message: string }>> {
    return apiClient.patch<ApiResponse<{ message: string }>>(`/financial/recurrences/${id}/status`, { status });
  },

  async deleteRecurrence(id: string): Promise<ApiResponse<{ message: string }>> {
    return apiClient.delete<ApiResponse<{ message: string }>>(`/financial/recurrences/${id}`);
  },

  // Indicadores e Relatórios
  async getSummary(year?: number, month?: number): Promise<ApiResponse<FinancialSummaryDTO>> {
    const q = new URLSearchParams();
    if (year) q.append('year', String(year));
    if (month) q.append('month', String(month));
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return apiClient.get<ApiResponse<FinancialSummaryDTO>>(`/financial/summary${queryStr}`);
  },

  async getReports(year?: number, month?: number): Promise<ApiResponse<FinancialReportsDTO>> {
    const q = new URLSearchParams();
    if (year) q.append('year', String(year));
    if (month) q.append('month', String(month));
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return apiClient.get<ApiResponse<FinancialReportsDTO>>(`/financial/reports${queryStr}`);
  },

  async getCostCenters(year?: number, month?: number): Promise<ApiResponse<CostCenterSummaryDTO[]>> {
    const q = new URLSearchParams();
    if (year) q.append('year', String(year));
    if (month) q.append('month', String(month));
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return apiClient.get<ApiResponse<CostCenterSummaryDTO[]>>(`/financial/cost-centers${queryStr}`);
  }
};

export function mapFinancialEntryDtoToEntity(dto: FinancialEntryDTO): FinancialEntry {
  return {
    id: dto.id,
    code: dto.code,
    type: dto.type,
    category: dto.category as FinancialCategory,
    entityName: dto.entityName,
    projectId: dto.projectId || undefined,
    projectCode: dto.projectCode || undefined,
    projectName: dto.projectName || undefined,
    machineId: dto.machineId || undefined,
    machineCode: dto.machineCode || undefined,
    machineName: dto.machineName || undefined,
    maintenanceId: dto.maintenanceId || undefined,
    maintenanceCode: dto.maintenanceCode || undefined,
    description: dto.description,
    competencyDate: dto.competencyDate ? dto.competencyDate.substring(0, 10) : '',
    competenceMonth: dto.competencyDate ? dto.competencyDate.substring(0, 7) : undefined,
    dueDate: dto.dueDate ? dto.dueDate.substring(0, 10) : '',
    paymentDate: dto.paymentDate ? dto.paymentDate.substring(0, 10) : undefined,
    amount: Number(dto.amount) || 0,
    paidAmount: Number(dto.paidAmount) || 0,
    status: dto.status,
    paymentMethod: (dto.paymentMethod as PaymentMethod) || undefined,
    invoiceNumber: dto.invoiceNumber || undefined,
    receiptDocUrl: dto.receiptDocUrl || undefined,
    isRecurring: Boolean(dto.isRecurring),
    recurrenceId: dto.recurrenceId || undefined,
    originType: dto.originType,
    notes: dto.notes || undefined,
  };
}

export function mapFinancialRecurrenceDtoToEntity(dto: FinancialRecurrenceDTO): FinancialRecurrence {
  return {
    id: dto.id,
    code: dto.code,
    type: dto.type,
    entityName: dto.entityName,
    description: dto.description,
    category: dto.category as FinancialCategory,
    amount: Number(dto.amount) || 0,
    dueDay: Number(dto.dueDay) || 1,
    startDate: dto.startDate ? dto.startDate.substring(0, 10) : '',
    endDate: dto.endDate ? dto.endDate.substring(0, 10) : undefined,
    paymentMethod: (dto.paymentMethod as PaymentMethod) || undefined,
    projectId: dto.projectId || undefined,
    machineId: dto.machineId || undefined,
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    notes: dto.notes || undefined,
  };
}

