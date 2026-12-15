import { apiClient, ApiResponse } from './apiClient';
import { LocationType, MachineStatus } from '@/shared/types';

export interface MachineDTO {
  id: string;
  code: string;
  name: string;
  type: string;
  category?: string;
  brand?: string;
  model?: string;
  year?: number | null;
  serialNumber?: string;
  chassi?: string;
  licensePlate?: string;
  status: MachineStatus;
  locationType: LocationType;
  locationName: string;
  hourlyRateBrl?: number | null;
  hourlyRate?: number | null;
  fuelType?: string;
  powerHp?: number | null;
  operatingWeightTon?: number | null;
  bucketCapacityM3?: number | null;
  photoUrl?: string;
  acquisitionDate?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MachineSummaryDTO {
  total: number;
  operating: number;
  available: number;
  maintenance: number;
  reserved: number;
  inactive: number;
  notInformed?: number;
}

export interface MachineFilterParams {
  search?: string;
  type?: string;
  category?: string;
  status?: string;
  locationType?: string;
  page?: number;
  limit?: number;
}

export interface CreateMachinePayload {
  code: string;
  name: string;
  type: string;
  brand?: string;
  model?: string;
  year?: number | null;
  serialNumber?: string;
  chassi?: string;
  licensePlate?: string;
  status?: MachineStatus;
  locationType?: LocationType;
  locationName?: string;
  hourlyRateBrl?: number | null;
  fuelType?: string;
  powerHp?: number | null;
  operatingWeightTon?: number | null;
  bucketCapacityM3?: number | null;
  photoUrl?: string;
  acquisitionDate?: string | null;
  notes?: string;
}

export interface UpdateMachinePayload {
  code?: string;
  name?: string;
  type?: string;
  brand?: string;
  model?: string;
  year?: number | null;
  serialNumber?: string;
  chassi?: string;
  licensePlate?: string;
  status?: MachineStatus;
  locationType?: LocationType;
  locationName?: string;
  hourlyRateBrl?: number | null;
  fuelType?: string;
  powerHp?: number | null;
  operatingWeightTon?: number | null;
  bucketCapacityM3?: number | null;
  photoUrl?: string;
  acquisitionDate?: string | null;
  notes?: string;
}

export interface UpdateMachineStatusPayload {
  status: MachineStatus;
  locationType?: LocationType;
  locationName?: string;
}

export interface MachinesListResponse {
  success: boolean;
  data: MachineDTO[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * GB Locações — Machines & Fleet API Service
 * 
 * Camada de comunicação com a API real de Máquinas e Frota em Go e PostgreSQL.
 */
export class MachinesApiService {
  /**
   * Consulta a lista de máquinas com paginação e múltiplos filtros
   */
  public async getMachines(params?: MachineFilterParams): Promise<MachinesListResponse> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.type && params.type !== 'todos') query.set('type', params.type);
    if (params?.category && params.category !== 'todos') query.set('category', params.category);
    if (params?.status && params.status !== 'todos') query.set('status', params.status);
    if (params?.locationType && params.locationType !== 'todos') query.set('location_type', params.locationType);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/machines${qs ? `?${qs}` : ''}`;
    return apiClient.get<MachinesListResponse>(endpoint);
  }

  /**
   * Consulta os indicadores estatísticos consolidados da frota
   */
  public async getMachineSummary(): Promise<ApiResponse<MachineSummaryDTO>> {
    return apiClient.get<ApiResponse<MachineSummaryDTO>>('/machines/summary');
  }

  /**
   * Consulta a ficha detalhada de um equipamento por UUID
   */
  public async getMachineById(id: string): Promise<ApiResponse<MachineDTO>> {
    return apiClient.get<ApiResponse<MachineDTO>>(`/machines/${id}`);
  }

  /**
   * Cadastra uma nova máquina no inventário
   */
  public async createMachine(payload: CreateMachinePayload): Promise<ApiResponse<MachineDTO>> {
    return apiClient.post<ApiResponse<MachineDTO>>('/machines', payload);
  }

  /**
   * Atualiza as informações cadastrais e técnicas da máquina
   */
  public async updateMachine(id: string, payload: UpdateMachinePayload): Promise<ApiResponse<MachineDTO>> {
    return apiClient.put<ApiResponse<MachineDTO>>(`/machines/${id}`, payload);
  }

  /**
   * Altera o status operacional e a localização da máquina
   */
  public async updateMachineStatus(id: string, payload: UpdateMachineStatusPayload): Promise<ApiResponse<MachineDTO>> {
    return apiClient.patch<ApiResponse<MachineDTO>>(`/machines/${id}/status`, payload);
  }

  /**
   * Executa a exclusão lógica do equipamento (bloqueado se status for 'operando')
   */
  public async deleteMachine(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/machines/${id}`);
  }
}

export const machinesApi = new MachinesApiService();
export default machinesApi;
