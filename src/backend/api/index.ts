/**
 * Backend API
 * 
 * This module exposes all backend services as a unified API.
 * It acts as the "controller" layer, wrapping services with
 * consistent error handling and response formatting.
 * 
 * In a real application, these would be HTTP endpoints.
 * Here, they're exported as functions that can be called directly
 * from the frontend, simulating API calls.
 */

import { ApiResponse } from '../types/index.js';
import { handleServiceCall, BackendError, successResponse } from '../utils/errors.js';

// Re-export types
export type { 
  UserRole, UserStatus, User, UserPublic, Session,
  TransactionType, Category, FinancialRecord,
  CreateUserRequest, UpdateUserRequest, LoginRequest, LoginResponse,
  CreateRecordRequest, UpdateRecordRequest, RecordFilters,
  PaginationParams, PaginatedResponse,
  DashboardSummary, CategoryTotal, MonthlyTrend,
  ApiResponse, ApiError, Permission
} from '../types/index.js';

// Re-export constants
export { ROLE_PERMISSIONS } from '../types/index.js';

// Import services
import * as authService from '../services/authService.js';
import * as userService from '../services/userService.js';
import * as recordService from '../services/recordService.js';
import * as dashboardService from '../services/dashboardService.js';

// Import auth utilities
import { authenticate } from '../middleware/auth.js';
import type { AuthContext } from '../middleware/auth.js';
export type { AuthContext } from '../middleware/auth.js';

// Import database for reset functionality
import { db } from '../store/database.js';

// ===== Auth API =====
export const api = {
  auth: {
    /**
     * POST /api/auth/login
     * Authenticate user and create session
     */
    login: async (email: string, password: string) => {
      return handleServiceCall(() => 
        Promise.resolve(authService.login({ email, password }))
      );
    },

    /**
     * POST /api/auth/logout
     * Invalidate current session
     */
    logout: async (token: string) => {
      return handleServiceCall(() =>
        Promise.resolve(authService.logout(token))
      );
    },

    /**
     * GET /api/auth/me
     * Get current authenticated user
     */
    getCurrentUser: async (token: string) => {
      return handleServiceCall(() =>
        Promise.resolve(authService.getCurrentUser(token))
      );
    },

    /**
     * POST /api/auth/refresh
     * Refresh session token
     */
    refreshSession: async (token: string) => {
      return handleServiceCall(() =>
        Promise.resolve(authService.refreshSession(token))
      );
    },

    /**
     * Validate token and get auth context
     */
    validateToken: (token: string): ApiResponse<AuthContext> => {
      try {
        const context = authenticate(token);
        return successResponse(context);
      } catch (error) {
        if (error instanceof BackendError) {
          return { success: false, error: error.toApiError() };
        }
        return { success: false, error: { code: 'UNKNOWN', message: 'Unknown error' } };
      }
    }
  },

  users: {
    /**
     * GET /api/users
     * List all users (admin only)
     */
    list: async (token: string, page?: number, limit?: number) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.getUsers(context, { page, limit }));
      });
    },

    /**
     * GET /api/users/:id
     * Get user by ID
     */
    getById: async (token: string, userId: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.getUserById(context, userId));
      });
    },

    /**
     * POST /api/users
     * Create a new user
     */
    create: async (token: string, data: { email: string; name: string; password: string; role: 'admin' | 'analyst' | 'viewer' }) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.createUser(context, data));
      });
    },

    /**
     * PUT /api/users/:id
     * Update a user
     */
    update: async (token: string, userId: string, data: { email?: string; name?: string; role?: 'admin' | 'analyst' | 'viewer'; status?: 'active' | 'inactive' }) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.updateUser(context, userId, data));
      });
    },

    /**
     * DELETE /api/users/:id
     * Delete a user
     */
    delete: async (token: string, userId: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        userService.deleteUser(context, userId);
        return Promise.resolve({ deleted: true });
      });
    },

    /**
     * PATCH /api/users/:id/status
     * Change user status
     */
    changeStatus: async (token: string, userId: string, status: 'active' | 'inactive') => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.changeUserStatus(context, userId, status));
      });
    },

    /**
     * GET /api/users/search
     * Search users
     */
    search: async (token: string, query: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(userService.searchUsers(context, query));
      });
    }
  },

  records: {
    /**
     * GET /api/records
     * List financial records with filtering
     */
    list: async (
      token: string,
      filters?: {
        type?: 'income' | 'expense';
        category?: string;
        startDate?: string;
        endDate?: string;
        minAmount?: number;
        maxAmount?: number;
        search?: string;
      },
      pagination?: { page?: number; limit?: number }
    ) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.getRecords(context, filters as any, pagination));
      });
    },

    /**
     * GET /api/records/:id
     * Get record by ID
     */
    getById: async (token: string, recordId: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.getRecordById(context, recordId));
      });
    },

    /**
     * POST /api/records
     * Create a new record
     */
    create: async (
      token: string,
      data: {
        amount: number;
        type: 'income' | 'expense';
        category: string;
        date: string;
        description?: string;
      }
    ) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.createRecord(context, data as any));
      });
    },

    /**
     * PUT /api/records/:id
     * Update a record
     */
    update: async (
      token: string,
      recordId: string,
      data: {
        amount?: number;
        type?: 'income' | 'expense';
        category?: string;
        date?: string;
        description?: string;
      }
    ) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.updateRecord(context, recordId, data as any));
      });
    },

    /**
     * DELETE /api/records/:id
     * Delete a record
     */
    delete: async (token: string, recordId: string, hardDelete?: boolean) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        recordService.deleteRecord(context, recordId, hardDelete);
        return Promise.resolve({ deleted: true });
      });
    },

    /**
     * POST /api/records/:id/restore
     * Restore a soft-deleted record
     */
    restore: async (token: string, recordId: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.restoreRecord(context, recordId));
      });
    },

    /**
     * POST /api/records/bulk
     * Bulk create records
     */
    bulkCreate: async (
      token: string,
      records: Array<{
        amount: number;
        type: 'income' | 'expense';
        category: string;
        date: string;
        description?: string;
      }>
    ) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(recordService.bulkCreateRecords(context, records as any));
      });
    }
  },

  dashboard: {
    /**
     * GET /api/dashboard/summary
     * Get complete dashboard summary
     */
    getSummary: async (
      token: string,
      dateRange?: { startDate?: string; endDate?: string }
    ) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getDashboardSummary(context, dateRange));
      });
    },

    /**
     * GET /api/dashboard/income
     * Get income summary
     */
    getIncomeSummary: async (token: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getIncomeSummary(context));
      });
    },

    /**
     * GET /api/dashboard/expenses
     * Get expense summary
     */
    getExpenseSummary: async (token: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getExpenseSummary(context));
      });
    },

    /**
     * GET /api/dashboard/balance-history
     * Get balance history over time
     */
    getBalanceHistory: async (token: string, days?: number) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getBalanceHistory(context, days));
      });
    },

    /**
     * GET /api/dashboard/insights
     * Get spending insights (analyst+ only)
     */
    getInsights: async (token: string) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getSpendingInsights(context));
      });
    },

    /**
     * GET /api/dashboard/comparison
     * Get period comparison
     */
    getPeriodComparison: async (token: string, days?: number) => {
      return handleServiceCall(() => {
        const context = authenticate(token);
        return Promise.resolve(dashboardService.getPeriodComparison(context, days));
      });
    }
  },

  // System utilities
  system: {
    /**
     * Reset database to initial state
     */
    resetDatabase: () => {
      db.reset();
      return { success: true, message: 'Database reset to initial state' };
    }
  }
};

export default api;
