// ===== User & Auth Types =====
export type UserRole = 'admin' | 'analyst' | 'viewer';
export type UserStatus = 'active' | 'inactive';

export interface User {
  id: string;
  email: string;
  name: string;
  password: string; // In real app, this would be hashed
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPublic extends Omit<User, 'password'> {}

export interface Session {
  token: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}

// ===== Financial Record Types =====
export type TransactionType = 'income' | 'expense';

export type Category = 
  | 'salary' 
  | 'freelance' 
  | 'investments' 
  | 'rental'
  | 'food' 
  | 'transport' 
  | 'utilities' 
  | 'entertainment'
  | 'healthcare'
  | 'education'
  | 'shopping'
  | 'travel'
  | 'other';

export interface FinancialRecord {
  id: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: Date;
  description: string;
  createdBy: string; // userId
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null; // Soft delete support
}

// ===== API Request/Response Types =====
export interface CreateUserRequest {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserRequest {
  email?: string;
  name?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserPublic;
}

export interface CreateRecordRequest {
  amount: number;
  type: TransactionType;
  category: Category;
  date: string;
  description?: string;
}

export interface UpdateRecordRequest {
  amount?: number;
  type?: TransactionType;
  category?: Category;
  date?: string;
  description?: string;
}

export interface RecordFilters {
  type?: TransactionType;
  category?: Category;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ===== Dashboard Summary Types =====
export interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  recordCount: number;
  categoryBreakdown: CategoryTotal[];
  recentTransactions: FinancialRecord[];
  monthlyTrends: MonthlyTrend[];
}

export interface CategoryTotal {
  category: Category;
  type: TransactionType;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrend {
  month: string; // YYYY-MM
  income: number;
  expenses: number;
  net: number;
}

// ===== API Response Types =====
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string>;
}

// ===== Permission Types =====
export type Permission = 
  | 'users:read'
  | 'users:create'
  | 'users:update'
  | 'users:delete'
  | 'records:read'
  | 'records:create'
  | 'records:update'
  | 'records:delete'
  | 'dashboard:read'
  | 'insights:read';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  viewer: ['dashboard:read'],
  analyst: ['dashboard:read', 'records:read', 'insights:read'],
  admin: [
    'users:read', 'users:create', 'users:update', 'users:delete',
    'records:read', 'records:create', 'records:update', 'records:delete',
    'dashboard:read', 'insights:read'
  ]
};
