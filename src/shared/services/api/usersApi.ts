import { apiClient, ApiResponse } from './apiClient';
import { SystemUser, UserRole, UserStatus } from '@/shared/types';

export interface CreateUserPayload {
  name: string;
  email: string;
  username?: string;
  password?: string;
  role: UserRole;
  department?: string;
  status?: UserStatus;
}

export interface UpdateUserPayload {
  name?: string;
  username?: string;
  email?: string;
  role?: UserRole;
  department?: string;
  status?: UserStatus;
}

export interface ResetPasswordPayload {
  newPassword?: string;
  password?: string;
}

export interface AuthSessionData {
  accessToken: string;
  expiresAt: string;
  user: SystemUser;
}

/**
 * GB Locações - Users & Auth API Service
 * 
 * Camada de integração para autenticação e gestão de usuários via API REST em Go.
 */
export class UsersApiService {
  // Autenticação
  public async login(loginInput: string, passwordInput: string): Promise<ApiResponse<AuthSessionData>> {
    const res = await apiClient.post<ApiResponse<AuthSessionData>>('/auth/login', {
      login: loginInput,
      password: passwordInput,
    });
    const token = res?.data?.accessToken || (res as any)?.accessToken;
    if (token) {
      apiClient.setAccessToken(token);
    }
    return res;
  }

  public async refresh(): Promise<ApiResponse<AuthSessionData>> {
    const res = await apiClient.post<ApiResponse<AuthSessionData>>('/auth/refresh');
    const token = res?.data?.accessToken || (res as any)?.accessToken;
    if (token) {
      apiClient.setAccessToken(token);
    }
    return res;
  }

  public async logout(): Promise<ApiResponse<{ message: string }>> {
    try {
      return await apiClient.post<ApiResponse<{ message: string }>>('/auth/logout');
    } finally {
      apiClient.setAccessToken(null);
    }
  }

  public async getMe(): Promise<ApiResponse<SystemUser>> {
    return apiClient.get<ApiResponse<SystemUser>>('/auth/me');
  }

  // Gestão de Usuários
  public async getUsers(params?: { search?: string; role?: string; status?: string }): Promise<ApiResponse<SystemUser[]>> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role && params.role !== 'todos') query.set('role', params.role);
    if (params?.status && params.status !== 'todos') query.set('status', params.status);

    const queryString = query.toString();
    const endpoint = queryString ? `/users?${queryString}` : '/users';
    return apiClient.get<ApiResponse<SystemUser[]>>(endpoint);
  }

  public async getUser(id: string): Promise<ApiResponse<SystemUser>> {
    return apiClient.get<ApiResponse<SystemUser>>(`/users/${id}`);
  }

  public async createUser(payload: CreateUserPayload): Promise<ApiResponse<SystemUser>> {
    return apiClient.post<ApiResponse<SystemUser>, CreateUserPayload>('/users', payload);
  }

  public async updateUser(id: string, payload: UpdateUserPayload): Promise<ApiResponse<SystemUser>> {
    return apiClient.put<ApiResponse<SystemUser>, UpdateUserPayload>(`/users/${id}`, payload);
  }

  public async toggleUserStatus(id: string, status: UserStatus): Promise<ApiResponse<SystemUser>> {
    return apiClient.patch<ApiResponse<SystemUser>, { status: UserStatus }>(`/users/${id}/status`, { status });
  }

  public async resetPassword(id: string, payload: ResetPasswordPayload): Promise<ApiResponse<{ message: string }>> {
    return apiClient.patch<ApiResponse<{ message: string }>, ResetPasswordPayload>(`/users/${id}/password`, payload);
  }
}

export const usersApi = new UsersApiService();
export default usersApi;
