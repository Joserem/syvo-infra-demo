import { apiClient, ApiResponse } from './apiClient';
import { ProjectStatus } from '@/shared/types';

export interface ProjectDTO {
  id: string;
  code: string;
  name: string;
  clientName: string;
  client?: string; // alias retrocompatível
  clientContact?: string;
  managerName?: string;
  manager?: string; // alias retrocompatível
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  contractValue?: number | null;
  budgetLimit?: number | null;
  budget?: number | null;
  costCenter?: string;
  startDate?: string | null;
  expectedEndDate?: string | null;
  estimatedEndDate?: string | null; // alias retrocompatível
  actualEndDate?: string | null;
  status: ProjectStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummaryDTO {
  total: number;
  planning: number;
  inProgress: number;
  paused: number;
  completed: number;
  canceled: number;
  totalContractValue: number;
}

export interface ProjectFilterParams {
  search?: string;
  status?: string;
  client?: string;
  city?: string;
  page?: number;
  limit?: number;
}

export interface CreateProjectPayload {
  code?: string;
  name: string;
  clientName: string;
  clientContact?: string;
  managerName?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  contractValue?: number | null;
  budgetLimit?: number | null;
  startDate?: string | null;
  expectedEndDate?: string | null;
  status?: ProjectStatus;
  notes?: string;
}

export interface UpdateProjectPayload {
  name: string;
  clientName: string;
  clientContact?: string;
  managerName?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  contractValue?: number | null;
  budgetLimit?: number | null;
  startDate?: string | null;
  expectedEndDate?: string | null;
  status?: ProjectStatus;
  notes?: string;
}

export interface UpdateProjectStatusPayload {
  status: ProjectStatus;
}

export interface ProjectsListResponse {
  success: boolean;
  data: ProjectDTO[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * GB Locações — Projects & Works API Service
 * 
 * Camada de comunicação com a API REST real de Gestão de Obras (Go + PostgreSQL).
 */
export class ProjectsApiService {
  /**
   * Consulta a lista de obras com busca textual, filtros e paginação estruturada
   */
  public async getProjects(params?: ProjectFilterParams): Promise<ProjectsListResponse> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'todos') query.set('status', params.status);
    if (params?.client) query.set('client', params.client);
    if (params?.city) query.set('city', params.city);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/projects${qs ? `?${qs}` : ''}`;
    return apiClient.get<ProjectsListResponse>(endpoint);
  }

  /**
   * Consulta os indicadores estatísticos e valores consolidados das obras
   */
  public async getProjectSummary(): Promise<ApiResponse<ProjectSummaryDTO>> {
    return apiClient.get<ApiResponse<ProjectSummaryDTO>>('/projects/summary');
  }

  /**
   * Consulta os dados cadastrais completos de uma obra por UUID
   */
  public async getProjectById(id: string): Promise<ApiResponse<ProjectDTO>> {
    const cleanId = (id || '').trim();
    if (!cleanId || cleanId === 'undefined' || cleanId === 'null') {
      throw new Error('Identificador da obra inválido ou não informado.');
    }
    return apiClient.get<ApiResponse<ProjectDTO>>(`/projects/${cleanId}`);
  }

  /**
   * Cadastra uma nova obra com suporte a código automático seguro
   */
  public async createProject(payload: CreateProjectPayload): Promise<ApiResponse<ProjectDTO>> {
    return apiClient.post<ApiResponse<ProjectDTO>>('/projects', payload);
  }

  /**
   * Atualiza as informações cadastrais e comerciais da obra
   */
  public async updateProject(id: string, payload: UpdateProjectPayload): Promise<ApiResponse<ProjectDTO>> {
    return apiClient.put<ApiResponse<ProjectDTO>>(`/projects/${id}`, payload);
  }

  /**
   * Altera exclusivamente o status operacional da obra
   */
  public async updateProjectStatus(id: string, payload: UpdateProjectStatusPayload): Promise<ApiResponse<ProjectDTO>> {
    return apiClient.patch<ApiResponse<ProjectDTO>>(`/projects/${id}/status`, payload);
  }

  /**
   * Executa a exclusão lógica (soft delete) da obra (restrito a Administradores)
   */
  public async deleteProject(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/projects/${id}`);
  }
}

export const projectsApi = new ProjectsApiService();
