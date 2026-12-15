import { apiClient, ApiResponse } from './apiClient';

export interface TeamMemberDTO {
  id: string;
  name: string;
  role: string;
  phone?: string;
  email?: string;
  cpf?: string;
  admissionDate?: string | null;
  status: 'ativo' | 'inativo';
  notes?: string;
  pixKeyType?: 'cpf' | 'telefone' | 'email' | 'aleatoria';
  pixKey?: string;
  pixHolderName?: string;
  cnhNumber?: string;
  cnhCategory?: string;
  cnhExpiry?: string | null;
  certifications?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TeamMemberSummaryDTO {
  total: number;
  active: number;
  inactive: number;
}

export interface TeamMemberFilterParams {
  search?: string;
  role?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreateTeamMemberPayload {
  name: string;
  role: string;
  phone?: string;
  email?: string;
  cpf?: string;
  admissionDate?: string | null;
  status?: 'ativo' | 'inativo';
  notes?: string;
  pixKeyType?: string;
  pixKey?: string;
  pixHolderName?: string;
  cnhNumber?: string;
  cnhCategory?: string;
  cnhExpiry?: string | null;
  certifications?: string[];
}

export interface UpdateTeamMemberPayload {
  name?: string;
  role?: string;
  phone?: string;
  email?: string;
  cpf?: string;
  admissionDate?: string | null;
  status?: 'ativo' | 'inativo';
  notes?: string;
  pixKeyType?: string;
  pixKey?: string;
  pixHolderName?: string;
  cnhNumber?: string;
  cnhCategory?: string;
  cnhExpiry?: string | null;
  certifications?: string[];
}

export interface UpdateTeamMemberStatusPayload {
  status: 'ativo' | 'inativo';
}

export interface TeamMembersListResponse {
  success: boolean;
  data: TeamMemberDTO[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * GB Locações — Team & Operators API Service
 * 
 * Camada de comunicação com a API real de Equipe e Operadores em Go e PostgreSQL.
 */
export class TeamApiService {
  /**
   * Consulta a lista de colaboradores com paginação e filtros
   */
  public async getTeamMembers(params?: TeamMemberFilterParams): Promise<TeamMembersListResponse> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role && params.role !== 'todos') query.set('role', params.role);
    if (params?.status && params.status !== 'todos') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/team-members${qs ? `?${qs}` : ''}`;
    return apiClient.get<TeamMembersListResponse>(endpoint);
  }

  /**
   * Consulta os indicadores estatísticos consolidados da equipe (total, ativos, inativos)
   */
  public async getTeamMemberSummary(): Promise<ApiResponse<TeamMemberSummaryDTO>> {
    return apiClient.get<ApiResponse<TeamMemberSummaryDTO>>('/team-members/summary');
  }

  /**
   * Consulta a ficha detalhada de um colaborador por UUID
   */
  public async getTeamMemberById(id: string): Promise<ApiResponse<TeamMemberDTO>> {
    return apiClient.get<ApiResponse<TeamMemberDTO>>(`/team-members/${id}`);
  }

  /**
   * Cadastra um novo colaborador na equipe
   */
  public async createTeamMember(payload: CreateTeamMemberPayload): Promise<ApiResponse<TeamMemberDTO>> {
    return apiClient.post<ApiResponse<TeamMemberDTO>>('/team-members', payload);
  }

  /**
   * Atualiza as informações cadastrais e complementares do colaborador
   */
  public async updateTeamMember(id: string, payload: UpdateTeamMemberPayload): Promise<ApiResponse<TeamMemberDTO>> {
    return apiClient.put<ApiResponse<TeamMemberDTO>>(`/team-members/${id}`, payload);
  }

  /**
   * Altera estritamente o status cadastral (ativo / inativo) do colaborador
   */
  public async updateTeamMemberStatus(id: string, payload: UpdateTeamMemberStatusPayload): Promise<ApiResponse<TeamMemberDTO>> {
    return apiClient.patch<ApiResponse<TeamMemberDTO>>(`/team-members/${id}/status`, payload);
  }

  /**
   * Executa a exclusão lógica do colaborador (soft delete restrito a Administradores)
   */
  public async deleteTeamMember(id: string): Promise<ApiResponse<void>> {
    return apiClient.delete<ApiResponse<void>>(`/team-members/${id}`);
  }
}

export const teamApi = new TeamApiService();
