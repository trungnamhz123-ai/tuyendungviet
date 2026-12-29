import { APP_CONFIG } from '@/lib/config';
import { tokenStorage } from '@/core/storage/token.storage';
import { ApiResponse } from '@/types/api';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
}

export class HttpClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const isBrowserRelativeApi =
      typeof window !== 'undefined' && endpoint.startsWith('/api');
    const fullUrl = endpoint.startsWith('http')
      ? endpoint
      : isBrowserRelativeApi
      ? endpoint
      : `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

    if (!params) return fullUrl;

    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    return queryString ? `${fullUrl}?${queryString}` : fullUrl;
  }

  private getHeaders(customHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...customHeaders,
    };

    const token = tokenStorage.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & { params?: Record<string, string | number | boolean | undefined> } = {}
  ): Promise<ApiResponse<T>> {
    const { params, headers: customHeaders, ...restOptions } = options;
    const url = this.buildUrl(endpoint, params);
    const headers = this.getHeaders(customHeaders as Record<string, string>);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), APP_CONFIG.TIMEOUT);

    try {
      const response = await fetch(url, {
        ...restOptions,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data: ApiResponse<T> = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || `HTTP Error ${response.status}`,
          data: data.data || (null as unknown as T),
          errors: data.errors,
          timestamp: data.timestamp || new Date().toISOString(),
        };
      }

      return data;
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      let errorMessage = error instanceof Error ? error.message : 'Lỗi kết nối máy chủ';
      if (errorMessage.toLowerCase().includes('aborted') || errorMessage.includes('AbortError')) {
        errorMessage = 'Kết nối tới máy chủ bị quá thời gian. Vui lòng kiểm tra lại kết nối mạng và thử lại!';
      }
      return {
        success: false,
        message: errorMessage,
        data: null as unknown as T,
        timestamp: new Date().toISOString(),
      };
    }
  }

  public async get<T>(endpoint: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  public async post<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async put<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async patch<T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public async delete<T>(endpoint: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  public createSuccessResponse<T>(data: T, message: string = 'Success'): ApiResponse<T> {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }
}

export const apiClient = new HttpClient(APP_CONFIG.API_BASE_URL);
