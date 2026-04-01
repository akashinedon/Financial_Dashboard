/**
 * Dashboard Service
 * 
 * Provides aggregated data and analytics for the dashboard:
 * - Summary statistics
 * - Category breakdowns
 * - Trends over time
 * - Recent activity
 */

import { db } from '../store/database.js';
import { 
  FinancialRecord,
  DashboardSummary,
  CategoryTotal,
  MonthlyTrend,
  Category,
  TransactionType
} from '../types/index.js';
import { 
  AuthContext, 
  requirePermission,
  requireAnyPermission
} from '../middleware/auth.js';

/**
 * Get complete dashboard summary
 */
export const getDashboardSummary = (
  context: AuthContext,
  dateRange?: { startDate?: string; endDate?: string }
): DashboardSummary => {
  requirePermission(context, 'dashboard:read');

  let records = db.getRecords();

  // Apply date range filter if provided
  if (dateRange?.startDate) {
    const start = new Date(dateRange.startDate);
    records = records.filter(r => new Date(r.date) >= start);
  }
  if (dateRange?.endDate) {
    const end = new Date(dateRange.endDate);
    end.setHours(23, 59, 59, 999);
    records = records.filter(r => new Date(r.date) <= end);
  }

  const totalIncome = calculateTotalByType(records, 'income');
  const totalExpenses = calculateTotalByType(records, 'expense');
  const netBalance = totalIncome - totalExpenses;
  const recordCount = records.length;
  const categoryBreakdown = calculateCategoryBreakdown(records);
  const recentTransactions = getRecentTransactions(records, 10);
  const monthlyTrends = calculateMonthlyTrends(records, 6);

  return {
    totalIncome,
    totalExpenses,
    netBalance,
    recordCount,
    categoryBreakdown,
    recentTransactions,
    monthlyTrends
  };
};

/**
 * Calculate total amount by transaction type
 */
const calculateTotalByType = (
  records: FinancialRecord[],
  type: TransactionType
): number => {
  return records
    .filter(r => r.type === type)
    .reduce((sum, r) => sum + r.amount, 0);
};

/**
 * Calculate breakdown by category
 */
const calculateCategoryBreakdown = (records: FinancialRecord[]): CategoryTotal[] => {
  const breakdown: Map<string, CategoryTotal> = new Map();
  
  // Calculate totals per type
  const totalIncome = calculateTotalByType(records, 'income');
  const totalExpenses = calculateTotalByType(records, 'expense');

  for (const record of records) {
    const key = `${record.category}-${record.type}`;
    const existing = breakdown.get(key);
    
    if (existing) {
      existing.total += record.amount;
      existing.count += 1;
    } else {
      breakdown.set(key, {
        category: record.category,
        type: record.type,
        total: record.amount,
        count: 1,
        percentage: 0
      });
    }
  }

  // Calculate percentages
  const result = Array.from(breakdown.values()).map(item => {
    const typeTotal = item.type === 'income' ? totalIncome : totalExpenses;
    return {
      ...item,
      total: Math.round(item.total * 100) / 100,
      percentage: typeTotal > 0 
        ? Math.round((item.total / typeTotal) * 10000) / 100 
        : 0
    };
  });

  // Sort by total descending
  return result.sort((a, b) => b.total - a.total);
};

/**
 * Get recent transactions
 */
const getRecentTransactions = (
  records: FinancialRecord[],
  limit: number
): FinancialRecord[] => {
  return [...records]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit);
};

/**
 * Calculate monthly trends
 */
const calculateMonthlyTrends = (
  records: FinancialRecord[],
  months: number
): MonthlyTrend[] => {
  const trends: Map<string, MonthlyTrend> = new Map();
  
  // Initialize last N months
  const now = new Date();
  for (let i = 0; i < months; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    trends.set(key, {
      month: key,
      income: 0,
      expenses: 0,
      net: 0
    });
  }

  // Aggregate data
  for (const record of records) {
    const date = new Date(record.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    const trend = trends.get(key);
    if (trend) {
      if (record.type === 'income') {
        trend.income += record.amount;
      } else {
        trend.expenses += record.amount;
      }
      trend.net = trend.income - trend.expenses;
    }
  }

  // Convert to array and round values
  return Array.from(trends.values())
    .map(t => ({
      ...t,
      income: Math.round(t.income * 100) / 100,
      expenses: Math.round(t.expenses * 100) / 100,
      net: Math.round(t.net * 100) / 100
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
};

/**
 * Get income summary
 */
export const getIncomeSummary = (
  context: AuthContext
): { total: number; byCategory: CategoryTotal[] } => {
  requireAnyPermission(context, ['dashboard:read', 'insights:read']);

  const records = db.getRecords().filter(r => r.type === 'income');
  const total = records.reduce((sum, r) => sum + r.amount, 0);
  
  const categoryMap = new Map<Category, { total: number; count: number }>();
  
  for (const record of records) {
    const existing = categoryMap.get(record.category);
    if (existing) {
      existing.total += record.amount;
      existing.count += 1;
    } else {
      categoryMap.set(record.category, { total: record.amount, count: 1 });
    }
  }

  const byCategory: CategoryTotal[] = Array.from(categoryMap.entries())
    .map(([category, data]) => ({
      category,
      type: 'income' as TransactionType,
      total: Math.round(data.total * 100) / 100,
      count: data.count,
      percentage: total > 0 ? Math.round((data.total / total) * 10000) / 100 : 0
    }))
    .sort((a, b) => b.total - a.total);

  return { total: Math.round(total * 100) / 100, byCategory };
};

/**
 * Get expense summary
 */
export const getExpenseSummary = (
  context: AuthContext
): { total: number; byCategory: CategoryTotal[] } => {
  requireAnyPermission(context, ['dashboard:read', 'insights:read']);

  const records = db.getRecords().filter(r => r.type === 'expense');
  const total = records.reduce((sum, r) => sum + r.amount, 0);
  
  const categoryMap = new Map<Category, { total: number; count: number }>();
  
  for (const record of records) {
    const existing = categoryMap.get(record.category);
    if (existing) {
      existing.total += record.amount;
      existing.count += 1;
    } else {
      categoryMap.set(record.category, { total: record.amount, count: 1 });
    }
  }

  const byCategory: CategoryTotal[] = Array.from(categoryMap.entries())
    .map(([category, data]) => ({
      category,
      type: 'expense' as TransactionType,
      total: Math.round(data.total * 100) / 100,
      count: data.count,
      percentage: total > 0 ? Math.round((data.total / total) * 10000) / 100 : 0
    }))
    .sort((a, b) => b.total - a.total);

  return { total: Math.round(total * 100) / 100, byCategory };
};

/**
 * Get balance history (cumulative over time)
 */
export const getBalanceHistory = (
  context: AuthContext,
  days: number = 30
): { date: string; balance: number }[] => {
  requireAnyPermission(context, ['dashboard:read', 'insights:read']);

  const records = db.getRecords();
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  
  // Get all records before the start date for initial balance
  let runningBalance = records
    .filter(r => new Date(r.date) < startDate)
    .reduce((sum, r) => sum + (r.type === 'income' ? r.amount : -r.amount), 0);

  const history: { date: string; balance: number }[] = [];
  
  // Group records by day
  const dailyChanges = new Map<string, number>();
  
  for (const record of records) {
    const date = new Date(record.date);
    if (date >= startDate && date <= now) {
      const dateKey = date.toISOString().split('T')[0];
      const change = record.type === 'income' ? record.amount : -record.amount;
      dailyChanges.set(dateKey, (dailyChanges.get(dateKey) || 0) + change);
    }
  }

  // Build history for each day
  for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
    const dateKey = d.toISOString().split('T')[0];
    runningBalance += dailyChanges.get(dateKey) || 0;
    history.push({
      date: dateKey,
      balance: Math.round(runningBalance * 100) / 100
    });
  }

  return history;
};

/**
 * Get spending insights
 */
export const getSpendingInsights = (
  context: AuthContext
): {
  avgDailySpending: number;
  avgMonthlySpending: number;
  highestSpendingCategory: string;
  lowestSpendingCategory: string;
  savingsRate: number;
} => {
  requirePermission(context, 'insights:read');

  const records = db.getRecords();
  const expenses = records.filter(r => r.type === 'expense');
  const income = records.filter(r => r.type === 'income');

  // Calculate date range
  if (records.length === 0) {
    return {
      avgDailySpending: 0,
      avgMonthlySpending: 0,
      highestSpendingCategory: 'N/A',
      lowestSpendingCategory: 'N/A',
      savingsRate: 0
    };
  }

  const dates = records.map(r => new Date(r.date).getTime());
  const minDate = Math.min(...dates);
  const maxDate = Math.max(...dates);
  const dayRange = Math.max(1, Math.ceil((maxDate - minDate) / (24 * 60 * 60 * 1000)));
  const monthRange = Math.max(1, dayRange / 30);

  const totalExpenses = expenses.reduce((sum, r) => sum + r.amount, 0);
  const totalIncome = income.reduce((sum, r) => sum + r.amount, 0);

  // Category spending
  const categorySpending = new Map<string, number>();
  for (const expense of expenses) {
    categorySpending.set(
      expense.category,
      (categorySpending.get(expense.category) || 0) + expense.amount
    );
  }

  const sortedCategories = Array.from(categorySpending.entries())
    .sort((a, b) => b[1] - a[1]);

  return {
    avgDailySpending: Math.round((totalExpenses / dayRange) * 100) / 100,
    avgMonthlySpending: Math.round((totalExpenses / monthRange) * 100) / 100,
    highestSpendingCategory: sortedCategories[0]?.[0] || 'N/A',
    lowestSpendingCategory: sortedCategories[sortedCategories.length - 1]?.[0] || 'N/A',
    savingsRate: totalIncome > 0 
      ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 10000) / 100 
      : 0
  };
};

/**
 * Get comparison with previous period
 */
export const getPeriodComparison = (
  context: AuthContext,
  days: number = 30
): {
  currentPeriod: { income: number; expenses: number; net: number };
  previousPeriod: { income: number; expenses: number; net: number };
  change: { income: number; expenses: number; net: number };
} => {
  requireAnyPermission(context, ['dashboard:read', 'insights:read']);

  const records = db.getRecords();
  const now = new Date();
  const currentStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousStart = new Date(currentStart.getTime() - days * 24 * 60 * 60 * 1000);

  const currentRecords = records.filter(r => {
    const date = new Date(r.date);
    return date >= currentStart && date <= now;
  });

  const previousRecords = records.filter(r => {
    const date = new Date(r.date);
    return date >= previousStart && date < currentStart;
  });

  const calcPeriod = (recs: FinancialRecord[]) => {
    const income = recs.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const expenses = recs.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    return { income, expenses, net: income - expenses };
  };

  const currentPeriod = calcPeriod(currentRecords);
  const previousPeriod = calcPeriod(previousRecords);

  const calcChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 10000) / 100;
  };

  return {
    currentPeriod: {
      income: Math.round(currentPeriod.income * 100) / 100,
      expenses: Math.round(currentPeriod.expenses * 100) / 100,
      net: Math.round(currentPeriod.net * 100) / 100
    },
    previousPeriod: {
      income: Math.round(previousPeriod.income * 100) / 100,
      expenses: Math.round(previousPeriod.expenses * 100) / 100,
      net: Math.round(previousPeriod.net * 100) / 100
    },
    change: {
      income: calcChange(currentPeriod.income, previousPeriod.income),
      expenses: calcChange(currentPeriod.expenses, previousPeriod.expenses),
      net: calcChange(currentPeriod.net, previousPeriod.net)
    }
  };
};
