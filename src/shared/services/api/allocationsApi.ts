/**
 * GB Locações — Allocations & Project Completion API Service
 * 
 * Camada de integração com a API REST real de Alocações Operacionais,
 * Desmobilizações, Transferências, Designações de Operadores e Encerramento de Obras (Go + PostgreSQL).
 */

import { apiClient, ApiResponse } from './apiClient';
import { LocationType, MachineStatus, ProjectStatus } from '@/shared/types';

// ==============================================================================
// DTOs e Tipos de Domínio
// ==============================================================================

export interface OperatorAssignmentSummary {
  assignmentId: string;
  teamMemberId: string;
  memberName: string;
  name?: string;
  memberRole: string;
  role?: string;
  phone?: string;
  notes?: string;
  assignedAt: string;
}

/**
 * Retorna o nome amigável do operador designado ou 'Sem operador designado' caso ausente.
 * Garante que nenhum 'undefined', 'null' ou valor técnico seja exibido na UI.
 */
export const getOperatorDisplayName = (operator?: OperatorAssignmentSummary | null): string => {
  if (!operator) return 'Sem operador designado';
  const name = operator.memberName || operator.name;
  return (name && name.trim()) ? name.trim() : 'Sem operador designado';
};

export interface MachineAssignmentSummary {
  assignmentId: string;
  machineId: string;
  code: string;
  name: string;
  type: string;
  assignedAt: string;
}

export interface MachineAllocationDetail {
  id: string;
  machineId: string;
  machineCode: string;
  machineName: string;
  machineType: string;
  machinePhoto?: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  allocatedAt: string;
  releasedAt?: string | null;
  notes: string;
  activeOperator?: OperatorAssignmentSummary | null;
  createdBy: string;
  releasedBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamAllocationDetail {
  id: string;
  teamMemberId: string;
  memberName: string;
  memberRole: string;
  memberPhone?: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  allocatedAt: string;
  releasedAt?: string | null;
  roleOnProject: string;
  notes: string;
  assignedMachine?: MachineAssignmentSummary | null;
  createdBy: string;
  releasedBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCompletionCheckDTO {
  projectId: string;
  projectCode: string;
  projectName: string;
  currentStatus: ProjectStatus;
  canComplete: boolean;
  activeMachinesCount: number;
  activeTeamMembersCount: number;
  activeAssignmentsCount: number;
  pendingMachines: MachineAllocationDetail[];
  pendingTeamMembers: TeamAllocationDetail[];
  blockingIssues: string[];
}

export interface MobilizeMachinePayload {
  machineId: string;
  projectId: string;
  allocatedAt?: string;
  notes?: string;
  operatorTeamMemberId?: string;
}

export interface DemobilizeMachinePayload {
  releasedAt?: string;
  locationType?: LocationType;
  locationName?: string;
  targetStatus?: MachineStatus;
  notes?: string;
}

export interface TransferMachinePayload {
  targetProjectId: string;
  transferDate?: string;
  notes?: string;
}

export interface MobilizeTeamMemberPayload {
  teamMemberId: string;
  projectId: string;
  roleOnProject?: string;
  allocatedAt?: string;
  notes?: string;
  assignToMachineAllocationId?: string;
}

export interface DemobilizeTeamMemberPayload {
  releasedAt?: string;
  notes?: string;
}

export interface TransferTeamMemberPayload {
  targetProjectId: string;
  transferDate?: string;
  roleOnProject?: string;
  notes?: string;
}

export interface AssignOperatorPayload {
  machineAllocationId: string;
  teamAllocationId: string;
  assignedAt?: string;
  notes?: string;
}

export interface UnassignOperatorPayload {
  unassignedAt?: string;
  notes?: string;
}

export interface CompleteProjectPayload {
  completedAt?: string;
  notes?: string;
}

export interface ReopenProjectPayload {
  reason: string;
  targetStatus?: ProjectStatus;
}

// ==============================================================================
// Classe de Serviço
// ==============================================================================

export class AllocationsApiService {
  // --- Máquinas: Mobilização, Desmobilização e Transferência ---

  public async mobilizeMachine(payload: MobilizeMachinePayload): Promise<ApiResponse<MachineAllocationDetail>> {
    return apiClient.post<ApiResponse<MachineAllocationDetail>>('/allocations/machines/mobilize', payload);
  }

  public async demobilizeMachine(allocId: string, payload?: DemobilizeMachinePayload): Promise<ApiResponse<void>> {
    return apiClient.post<ApiResponse<void>>(`/allocations/machines/${allocId}/demobilize`, payload || {});
  }

  public async transferMachine(allocId: string, payload: TransferMachinePayload): Promise<ApiResponse<MachineAllocationDetail>> {
    return apiClient.post<ApiResponse<MachineAllocationDetail>>(`/allocations/machines/${allocId}/transfer`, payload);
  }

  // --- Colaboradores: Mobilização, Desmobilização e Transferência ---

  public async mobilizeTeamMember(payload: MobilizeTeamMemberPayload): Promise<ApiResponse<TeamAllocationDetail>> {
    return apiClient.post<ApiResponse<TeamAllocationDetail>>('/allocations/team/mobilize', payload);
  }

  public async demobilizeTeamMember(allocId: string, payload?: DemobilizeTeamMemberPayload): Promise<ApiResponse<void>> {
    return apiClient.post<ApiResponse<void>>(`/allocations/team/${allocId}/demobilize`, payload || {});
  }

  public async transferTeamMember(allocId: string, payload: TransferTeamMemberPayload): Promise<ApiResponse<TeamAllocationDetail>> {
    return apiClient.post<ApiResponse<TeamAllocationDetail>>(`/allocations/team/${allocId}/transfer`, payload);
  }

  // --- Designação Operador <-> Máquina ---

  public async assignOperator(payload: AssignOperatorPayload): Promise<ApiResponse<void>> {
    return apiClient.post<ApiResponse<void>>('/allocations/operators/assign', payload);
  }

  public async unassignOperator(assignmentId: string, payload?: UnassignOperatorPayload): Promise<ApiResponse<void>> {
    return apiClient.post<ApiResponse<void>>(`/allocations/operators/${assignmentId}/unassign`, payload || {});
  }

  // --- Consultas e Listagens Operacionais ---

  public async getProjectMachines(projectId: string, activeOnly: boolean = true): Promise<ApiResponse<MachineAllocationDetail[]>> {
    return apiClient.get<ApiResponse<MachineAllocationDetail[]>>(`/allocations/projects/${projectId}/machines?active_only=${activeOnly}`);
  }

  public async getProjectTeam(projectId: string, activeOnly: boolean = true): Promise<ApiResponse<TeamAllocationDetail[]>> {
    return apiClient.get<ApiResponse<TeamAllocationDetail[]>>(`/allocations/projects/${projectId}/team?active_only=${activeOnly}`);
  }

  public async getMachineHistory(machineId: string): Promise<ApiResponse<MachineAllocationDetail[]>> {
    return apiClient.get<ApiResponse<MachineAllocationDetail[]>>(`/allocations/machines/${machineId}/history`);
  }

  public async getTeamMemberHistory(memberId: string): Promise<ApiResponse<TeamAllocationDetail[]>> {
    return apiClient.get<ApiResponse<TeamAllocationDetail[]>>(`/allocations/team/${memberId}/history`);
  }

  // --- Encerramento e Reabertura de Obras ---

  public async checkProjectCompletion(projectId: string): Promise<ApiResponse<ProjectCompletionCheckDTO>> {
    return apiClient.get<ApiResponse<ProjectCompletionCheckDTO>>(`/projects/${projectId}/completion-check`);
  }

  public async completeProject(projectId: string, payload?: CompleteProjectPayload): Promise<ApiResponse<any>> {
    return apiClient.post<ApiResponse<any>>(`/projects/${projectId}/complete`, payload || {});
  }

  public async reopenProject(projectId: string, payload: ReopenProjectPayload): Promise<ApiResponse<any>> {
    return apiClient.post<ApiResponse<any>>(`/projects/${projectId}/reopen`, payload);
  }
}

export const allocationsApi = new AllocationsApiService();
export default allocationsApi;
