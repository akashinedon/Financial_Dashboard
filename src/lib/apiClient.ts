import type {
  ApiResponse,
  LoginResponse,
  UserPublic,
  CreateUserRequest,
  UpdateUserRequest,
  FinancialRecord,
  CreateRecordRequest,
  UpdateRecordRequest,
  RecordFilters,
  PaginationParams,
  PaginatedResponse,
  DashboardSummary,
  CategoryTotal,
  MonthlyTrend
} from '../backend/types';

type SpendingInsights = {
  avgDailySpending: number;
  avgMonthlySpending: number;
  highestSpendingCategory: string;
  lowestSpendingCategory: string;
  savingsRate: number;
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)
  || 'https://financial-dashboard-backend-two.vercel.app';

const jsonHeaders = { 'Content-Type': 'application/json' } as const;

const toQuery = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
};

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<ApiResponse<T>> {
  const { token, headers, ...rest } = options;
  const authHeader = token ? { Authorization: `Bearer ${token}` } : undefined;
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...jsonHeaders,
        ...headers,
        ...authHeader
      }
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const body = isJson ? await res.json() : null;

    if (isJson && typeof body === 'object' && body !== null && 'success' in body) {
      return body as ApiResponse<T>;
    }

    if (!res.ok) {
      return {
        success: false,
        error: {
          code: 'HTTP_ERROR',
          message: `Request failed with status ${res.status}`
        }
      } as ApiResponse<T>;
    }

    return { success: true, data: body as T } as ApiResponse<T>;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error';
    return { success: false, error: { code: 'NETWORK_ERROR', message } } as ApiResponse<T>;
  }
}

export const apiClient = {
  auth: {
    login: (email: string, password: string) =>
      request<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      }),

    logout: (token: string) =>
      request<{ success: boolean }>('/api/auth/logout', {
        method: 'POST',
        token,
        body: JSON.stringify({ token })
      }),

    getCurrentUser: (token: string) =>
      request<UserPublic>('/api/auth/me', { method: 'GET', token }),

    refreshSession: (token: string) =>
      request<LoginResponse>('/api/auth/refresh', {
        method: 'POST',
        token,
        body: JSON.stringify({ token })
      })
  },

  users: {
    list: (token: string, page?: number, limit?: number) =>
      request<PaginatedResponse<UserPublic>>(
        `/api/users${toQuery({ page, limit })}`,
        { method: 'GET', token }
      ),

    getById: (token: string, id: string) =>
      request<UserPublic>(`/api/users/${id}`, { method: 'GET', token }),

    create: (token: string, data: CreateUserRequest) =>
      request<UserPublic>('/api/users', {
        method: 'POST',
        token,
        body: JSON.stringify(data)
      }),

    update: (token: string, id: string, data: UpdateUserRequest) =>
      request<UserPublic>(`/api/users/${id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify(data)
      }),

    delete: (token: string, id: string) =>
      request<{ deleted: boolean }>(`/api/users/${id}`, {
        method: 'DELETE',
        token
      }),

    changeStatus: (token: string, id: string, status: 'active' | 'inactive') =>
      request<UserPublic>(`/api/users/${id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status })
      }),

    search: (token: string, query: string) =>
      request<UserPublic[]>(`/api/users/search${toQuery({ q: query })}` as string, {
        method: 'GET',
        token
      })
  },

  records: {
    list: (
      token: string,
      filters?: RecordFilters,
      pagination?: PaginationParams
    ) => request<PaginatedResponse<FinancialRecord>>(
      `/api/records${toQuery({
        ...filters,
        minAmount: filters?.minAmount,
        maxAmount: filters?.maxAmount,
        page: pagination?.page,
        limit: pagination?.limit
      })}`,
      { method: 'GET', token }
    ),

    getById: (token: string, id: string) =>
      request<FinancialRecord>(`/api/records/${id}`, { method: 'GET', token }),

    create: (token: string, data: CreateRecordRequest) =>
      request<FinancialRecord>('/api/records', {
        method: 'POST',
        token,
        body: JSON.stringify(data)
      }),

    update: (token: string, id: string, data: UpdateRecordRequest) =>
      request<FinancialRecord>(`/api/records/${id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify(data)
      }),

    delete: (token: string, id: string, hardDelete?: boolean) =>
      request<{ deleted: boolean }>(`/api/records/${id}${toQuery({ hard: hardDelete })}`,
        { method: 'DELETE', token }),

    restore: (token: string, id: string) =>
      request<FinancialRecord>(`/api/records/${id}/restore`, { method: 'POST', token }),

    bulkCreate: (token: string, records: CreateRecordRequest[]) =>
      request<FinancialRecord[]>('/api/records/bulk', {
        method: 'POST',
        token,
        body: JSON.stringify(records)
      })
  },

  dashboard: {
    getSummary: (token: string, dateRange?: { startDate?: string; endDate?: string }) =>
      request<DashboardSummary>(`/api/dashboard/summary${toQuery(dateRange || {})}`, {
        method: 'GET',
        token
      }),

    getIncomeSummary: (token: string) =>
      request<{ total: number; byCategory: CategoryTotal[] }>(
        '/api/dashboard/income',
        { method: 'GET', token }
      ),

    getExpenseSummary: (token: string) =>
      request<{ total: number; byCategory: CategoryTotal[] }>(
        '/api/dashboard/expenses',
        { method: 'GET', token }
      ),

    getBalanceHistory: (token: string, days?: number) =>
      request<{ date: string; balance: number }[]>(
        `/api/dashboard/balance-history${toQuery({ days })}`,
        { method: 'GET', token }
      ),

    getInsights: (token: string) =>
      request<SpendingInsights>('/api/dashboard/insights', {
        method: 'GET',
        token
      }),

    getPeriodComparison: (token: string, days?: number) =>
      request<{
        currentPeriod: { income: number; expenses: number; net: number };
        previousPeriod: { income: number; expenses: number; net: number };
        change: { income: number; expenses: number; net: number };
      }>(`/api/dashboard/comparison${toQuery({ days })}`,
        { method: 'GET', token })
  }
};

export type ApiClient = typeof apiClient;
