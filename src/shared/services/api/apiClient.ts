/**
 * GB Locações - Centralized API Client
 * 
 * Camada de integração HTTP com o backend em Go e PostgreSQL.
 * Gerencia access tokens em memória, cookies HttpOnly de refresh token,
 * renovação automática transparente de sessão e normalização de erros.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export class ApiError extends Error {
  public statusCode: number;
  public code?: string;
  public details?: unknown;

  constructor(message: string, statusCode: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
  accessToken?: string;
  user?: T;
}

export class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;
  private onUnauthorizedCallback: (() => void) | null = null;
  private isRefreshing = false;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  public setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  public setOnUnauthorized(callback: () => void) {
    this.onUnauthorizedCallback = callback;
  }

  private getAuthHeaders(customHeaders?: HeadersInit): HeadersInit {
    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(this.accessToken ? { 'Authorization': `Bearer ${this.accessToken}` } : {}),
      ...customHeaders,
    };
  }

  public async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = this.getAuthHeaders(options.headers);

    const config: RequestInit = {
      credentials: 'include', // Envia e recebe cookies HttpOnly como gb_refresh_token
      ...options,
      headers,
    };

    let response = await fetch(url, config);

    // Se receber 401 e não for requisição de autenticação, tenta refresh transparente de sessão
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      const tokenBefore = this.accessToken;
      let newToken: string | null = null;

      // Se outra requisição paralela já rotacionou o token enquanto esta requisição estava em trânsito:
      if (this.accessToken && this.accessToken !== tokenBefore) {
        newToken = this.accessToken;
      } else {
        newToken = await this.tryRefreshToken();
      }

      if (newToken) {
        // Repete a requisição original com o novo token de acesso
        const retryHeaders = this.getAuthHeaders(options.headers);
        response = await fetch(url, { ...config, headers: retryHeaders });
      } else {
        if (this.onUnauthorizedCallback) {
          this.onUnauthorizedCallback();
        }
      }
    }

    if (!response.ok) {
      let payload: any = null;
      try {
        payload = await response.json();
      } catch (_) {
        // empty response
      }

      const message = payload?.error?.message || payload?.message || `Erro de conexão com o servidor (Status ${response.status})`;
      const code = payload?.error?.code || payload?.code || 'API_ERROR';
      const details = payload?.error?.details || payload?.details;

      throw new ApiError(message, response.status, code, details);
    }

    if (response.status === 204) {
      return null as unknown as T;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : (null as unknown as T);
  }

  private async tryRefreshToken(): Promise<string | null> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          credentials: 'include',
        });
        if (!res.ok) {
          this.setAccessToken(null);
          return null;
        }
        const data = await res.json();
        const token = data?.data?.accessToken || data?.accessToken;
        this.setAccessToken(token || null);
        return token || null;
      } catch {
        this.setAccessToken(null);
        return null;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  public get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  public post<T, B = unknown>(endpoint: string, body?: B): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public put<T, B = unknown>(endpoint: string, body?: B): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T, B = unknown>(endpoint: string, body?: B): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  public async upload<T>(endpoint: string, formData: FormData, method: 'POST' | 'PUT' | 'PATCH' = 'POST'): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      ...(this.accessToken ? { 'Authorization': `Bearer ${this.accessToken}` } : {}),
    };

    const config: RequestInit = {
      method,
      credentials: 'include',
      headers,
      body: formData,
    };

    let response = await fetch(url, config);
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      const newToken = await this.tryRefreshToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(url, { ...config, headers });
      } else if (this.onUnauthorizedCallback) {
        this.onUnauthorizedCallback();
      }
    }

    if (!response.ok) {
      let payload: any = null;
      try {
        payload = await response.json();
      } catch (_) {
        // empty response
      }
      const message = payload?.error?.message || payload?.message || `Erro de conexão com o servidor (Status ${response.status})`;
      const code = payload?.error?.code || payload?.code || 'API_ERROR';
      const details = payload?.error?.details || payload?.details;
      throw new ApiError(message, response.status, code, details);
    }

    if (response.status === 204) {
      return null as unknown as T;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : (null as unknown as T);
  }

  public async getBlob(endpoint: string): Promise<Blob> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      ...(this.accessToken ? { 'Authorization': `Bearer ${this.accessToken}` } : {}),
    };

    const config: RequestInit = {
      method: 'GET',
      credentials: 'include',
      headers,
    };

    let response = await fetch(url, config);
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      const newToken = await this.tryRefreshToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        response = await fetch(url, { ...config, headers });
      } else if (this.onUnauthorizedCallback) {
        this.onUnauthorizedCallback();
      }
    }

    if (!response.ok) {
      let payload: any = null;
      try {
        payload = await response.json();
      } catch (_) {
        // empty response
      }
      const message = payload?.error?.message || payload?.message || `Erro ao carregar arquivo (Status ${response.status})`;
      const code = payload?.error?.code || payload?.code || 'DOWNLOAD_ERROR';
      throw new ApiError(message, response.status, code);
    }

    return response.blob();
  }
}

export const apiClient = new ApiClient();
export default apiClient;
