import { apiClient, ApiResponse } from './apiClient';

export type BackendDocCategory = 
  | 'obras'
  | 'maquinas'
  | 'colaboradores'
  | 'manutencoes'
  | 'financeiro'
  | 'fiscal'
  | 'juridico'
  | 'gerais';

export type BackendDocEntityType = 
  | 'obra'
  | 'maquina'
  | 'colaborador'
  | 'manutencao'
  | 'financeiro'
  | 'geral';

export type BackendDocStatus = 
  | 'ativo'
  | 'substituido'
  | 'arquivado'
  | 'expirado';

export type BackendDocExpiryStatus = 
  | 'valido'
  | 'vencendo'
  | 'vencido'
  | 'sem_validade';

export interface DocumentDTO {
  id: string;
  code: string;
  title: string;
  description: string;
  category: BackendDocCategory;
  documentType: string;
  subcategory?: string;
  fileName: string;
  fileExtension: string;
  mimeType: string;
  fileSizeBytes: number;
  fileHash: string;
  issueDate?: string;
  expiryDate?: string;
  responsible: string;
  entityType: BackendDocEntityType;
  projectId?: string;
  machineId?: string;
  teamMemberId?: string;
  maintenanceId?: string;
  financialEntryId?: string;
  version: number;
  isCurrentVersion: boolean;
  rootDocumentId?: string;
  replacesDocumentId?: string;
  status: BackendDocStatus;
  notes: string;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  deletedBy?: string;
  // Campos enriquecidos da view detalhada (JOINs)
  projectName?: string;
  projectCode?: string;
  machineName?: string;
  machineCode?: string;
  teamMemberName?: string;
  maintenanceCode?: string;
  uploadedByName?: string;
  daysRemaining?: number;
  expiryStatus: BackendDocExpiryStatus;
}

export interface DocumentSummaryDTO {
  total: number;
  obras: number;
  maquinas: number;
  colaboradores: number;
  vencidosOuVencendo: number;
  vencidos: number;
  vencendo: number;
}

export interface DocumentAuditLogDTO {
  id: string;
  documentId: string;
  userId: string;
  userName?: string;
  action: 'upload' | 'download' | 'preview' | 'replace' | 'update_metadata' | 'delete';
  ipAddress: string;
  userAgent: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface DocumentFilterParams {
  search?: string;
  category?: BackendDocCategory;
  entityType?: BackendDocEntityType;
  projectId?: string;
  machineId?: string;
  teamMemberId?: string;
  maintenanceId?: string;
  status?: BackendDocStatus;
  expiryStatus?: BackendDocExpiryStatus;
  page?: number;
  pageSize?: number;
}

export interface DocumentsListResponse {
  success: boolean;
  data: DocumentDTO[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface UpdateDocumentPayload {
  title?: string;
  description?: string;
  category?: BackendDocCategory;
  documentType?: string;
  subcategory?: string;
  issueDate?: string;
  expiryDate?: string;
  responsible?: string;
  notes?: string;
}

export const documentsApi = {
  // 1. Listagem geral com filtros e paginação
  listDocuments: async (params: DocumentFilterParams = {}): Promise<DocumentsListResponse> => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.entityType) query.set('entityType', params.entityType);
    if (params.projectId) query.set('projectId', params.projectId);
    if (params.machineId) query.set('machineId', params.machineId);
    if (params.teamMemberId) query.set('teamMemberId', params.teamMemberId);
    if (params.maintenanceId) query.set('maintenanceId', params.maintenanceId);
    if (params.status) query.set('status', params.status);
    if (params.expiryStatus) query.set('expiryStatus', params.expiryStatus);
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));

    const qs = query.toString();
    const endpoint = `/documents${qs ? `?${qs}` : ''}`;
    return apiClient.get<DocumentsListResponse>(endpoint);
  },

  // 2. Consulta de metadados por ID
  getDocument: async (id: string): Promise<ApiResponse<DocumentDTO>> => {
    return apiClient.get<ApiResponse<DocumentDTO>>(`/documents/${id}`);
  },

  // 3. Indicadores consolidados do topo (cards)
  getSummary: async (): Promise<ApiResponse<DocumentSummaryDTO>> => {
    return apiClient.get<ApiResponse<DocumentSummaryDTO>>('/documents/summary');
  },

  // 4. Upload multipart/form-data
  uploadDocument: async (formData: FormData): Promise<{ success: boolean; data: DocumentDTO; message: string }> => {
    return apiClient.upload<{ success: boolean; data: DocumentDTO; message: string }>('/documents', formData);
  },

  // 5. Visualização autenticada via streaming (Blob/Object URL em memória)
  previewDocument: async (id: string): Promise<{ blob: Blob; objectUrl: string; blobUrl: string }> => {
    const blob = await apiClient.getBlob(`/documents/${id}/preview`);
    const objectUrl = URL.createObjectURL(blob);
    return { blob, objectUrl, blobUrl: objectUrl };
  },

  // 6. Download autenticado via streaming (sem expor token na URL do navegador)
  downloadDocument: async (id: string, preferredFileName?: string): Promise<void> => {
    const blob = await apiClient.getBlob(`/documents/${id}/download`);
    const downloadUrl = URL.createObjectURL(blob);
    try {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = preferredFileName || 'documento_download';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      // Limpeza de memória imediata
      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);
    }
  },

  // 7. Edição de metadados cadastrais
  updateDocument: async (id: string, payload: UpdateDocumentPayload): Promise<{ success: boolean; data: DocumentDTO; message: string }> => {
    return apiClient.patch<{ success: boolean; data: DocumentDTO; message: string }>(`/documents/${id}`, payload);
  },

  // 8. Substituição de arquivo gerando nova versão
  replaceDocument: async (id: string, formData: FormData): Promise<{ success: boolean; data: DocumentDTO; message: string }> => {
    return apiClient.upload<{ success: boolean; data: DocumentDTO; message: string }>(`/documents/${id}/replace`, formData);
  },

  // 9. Histórico de versões do documento
  getVersions: async (id: string): Promise<{ success: boolean; data: DocumentDTO[]; total: number }> => {
    return apiClient.get<{ success: boolean; data: DocumentDTO[]; total: number }>(`/documents/${id}/versions`);
  },

  // 10. Trilha de auditoria (document_audit_logs)
  getAuditLogs: async (id: string): Promise<{ success: boolean; data: DocumentAuditLogDTO[]; total: number }> => {
    return apiClient.get<{ success: boolean; data: DocumentAuditLogDTO[]; total: number }>(`/documents/${id}/audit-logs`);
  },

  // 11. Exclusão lógica
  deleteDocument: async (id: string): Promise<{ success: boolean; message: string }> => {
    return apiClient.delete<{ success: boolean; message: string }>(`/documents/${id}`);
  },

  // 12. Consulta de documentos por entidade vinculada (obra, maquina, operador, manutencao)
  listByEntity: async (entityType: BackendDocEntityType, entityId: string): Promise<{ success: boolean; data: DocumentDTO[]; total: number }> => {
    return apiClient.get<{ success: boolean; data: DocumentDTO[]; total: number }>(`/documents/entity/${entityType}/${entityId}`);
  },
};

export default documentsApi;
