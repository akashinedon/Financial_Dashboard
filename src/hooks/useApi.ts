/**
 * API Hook
 * 
 * Provides easy access to backend API with automatic token handling.
 */

import { useCallback, useState } from 'react';
import { api, ApiResponse } from '../backend/api';

const TOKEN_KEY = 'finance_auth_token';

const getToken = (): string => {
  return localStorage.getItem(TOKEN_KEY) || '';
};

// Generic hook for API calls with loading state
export const useApiCall = <T>() => {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const execute = useCallback(async (apiCall: () => Promise<ApiResponse<T>>) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiCall();
      if (result.success && result.data) {
        setData(result.data);
        return { success: true, data: result.data };
      } else {
        setError(result.error?.message || 'An error occurred');
        return { success: false, error: result.error };
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'An error occurred';
      setError(message);
      return { success: false, error: { code: 'ERROR', message } };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { data, error, isLoading, execute, setData };
};

// Dashboard API hooks
export const useDashboard = () => {
  const token = getToken();

  const getSummary = useCallback(async (dateRange?: { startDate?: string; endDate?: string }) => {
    return api.dashboard.getSummary(token, dateRange);
  }, [token]);

  const getIncomeSummary = useCallback(async () => {
    return api.dashboard.getIncomeSummary(token);
  }, [token]);

  const getExpenseSummary = useCallback(async () => {
    return api.dashboard.getExpenseSummary(token);
  }, [token]);

  const getBalanceHistory = useCallback(async (days?: number) => {
    return api.dashboard.getBalanceHistory(token, days);
  }, [token]);

  const getInsights = useCallback(async () => {
    return api.dashboard.getInsights(token);
  }, [token]);

  const getPeriodComparison = useCallback(async (days?: number) => {
    return api.dashboard.getPeriodComparison(token, days);
  }, [token]);

  return {
    getSummary,
    getIncomeSummary,
    getExpenseSummary,
    getBalanceHistory,
    getInsights,
    getPeriodComparison
  };
};

// Records API hooks
export const useRecords = () => {
  const token = getToken();

  const list = useCallback(async (
    filters?: {
      type?: 'income' | 'expense';
      category?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
    },
    pagination?: { page?: number; limit?: number }
  ) => {
    return api.records.list(token, filters, pagination);
  }, [token]);

  const getById = useCallback(async (id: string) => {
    return api.records.getById(token, id);
  }, [token]);

  const create = useCallback(async (data: {
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
    description?: string;
  }) => {
    return api.records.create(token, data);
  }, [token]);

  const update = useCallback(async (id: string, data: {
    amount?: number;
    type?: 'income' | 'expense';
    category?: string;
    date?: string;
    description?: string;
  }) => {
    return api.records.update(token, id, data);
  }, [token]);

  const remove = useCallback(async (id: string) => {
    return api.records.delete(token, id);
  }, [token]);

  return { list, getById, create, update, remove };
};

// Users API hooks
export const useUsers = () => {
  const token = getToken();

  const list = useCallback(async (page?: number, limit?: number) => {
    return api.users.list(token, page, limit);
  }, [token]);

  const getById = useCallback(async (id: string) => {
    return api.users.getById(token, id);
  }, [token]);

  const create = useCallback(async (data: {
    email: string;
    name: string;
    password: string;
    role: 'admin' | 'analyst' | 'viewer';
  }) => {
    return api.users.create(token, data);
  }, [token]);

  const update = useCallback(async (id: string, data: {
    email?: string;
    name?: string;
    role?: 'admin' | 'analyst' | 'viewer';
    status?: 'active' | 'inactive';
  }) => {
    return api.users.update(token, id, data);
  }, [token]);

  const remove = useCallback(async (id: string) => {
    return api.users.delete(token, id);
  }, [token]);

  const changeStatus = useCallback(async (id: string, status: 'active' | 'inactive') => {
    return api.users.changeStatus(token, id, status);
  }, [token]);

  return { list, getById, create, update, remove, changeStatus };
};

export default { useApiCall, useDashboard, useRecords, useUsers };
