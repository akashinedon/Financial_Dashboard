/**
 * Dashboard Component
 * 
 * Main dashboard displaying financial summary, charts, and recent activity.
 */

import React, { useEffect, useState } from 'react';
import { useDashboard, useApiCall } from '../hooks/useApi';
import { DashboardSummary, MonthlyTrend } from '../backend/api';

interface DashboardProps {
  userName: string;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (date: Date | string): string => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const Dashboard: React.FC<DashboardProps> = ({ userName }) => {
  const dashboardApi = useDashboard();
  const { data: summary, isLoading, execute } = useApiCall<DashboardSummary>();
  const [comparisonData, setComparisonData] = useState<{
    currentPeriod: { income: number; expenses: number; net: number };
    previousPeriod: { income: number; expenses: number; net: number };
    change: { income: number; expenses: number; net: number };
  } | null>(null);

  useEffect(() => {
    execute(() => dashboardApi.getSummary());
    loadComparison();
  }, []);

  const loadComparison = async () => {
    const result = await dashboardApi.getPeriodComparison(30);
    if (result.success && result.data) {
      setComparisonData(result.data);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="text-center text-slate-400 py-8">
        Failed to load dashboard data
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome back, {userName}!</h1>
          <p className="text-slate-400">Here's your financial overview</p>
        </div>
        <div className="text-sm text-slate-400">
          Last updated: {new Date().toLocaleString()}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-sm">Total Income</span>
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
              </svg>
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{formatCurrency(summary.totalIncome)}</div>
          {comparisonData && (
            <div className={`text-sm mt-2 ${comparisonData.change.income >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {comparisonData.change.income >= 0 ? '↑' : '↓'} {Math.abs(comparisonData.change.income)}% vs last month
            </div>
          )}
        </div>

        {/* Total Expenses */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-sm">Total Expenses</span>
            <div className="p-2 bg-red-500/10 rounded-lg">
              <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
              </svg>
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{formatCurrency(summary.totalExpenses)}</div>
          {comparisonData && (
            <div className={`text-sm mt-2 ${comparisonData.change.expenses <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {comparisonData.change.expenses >= 0 ? '↑' : '↓'} {Math.abs(comparisonData.change.expenses)}% vs last month
            </div>
          )}
        </div>

        {/* Net Balance */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-sm">Net Balance</span>
            <div className={`p-2 ${summary.netBalance >= 0 ? 'bg-blue-500/10' : 'bg-orange-500/10'} rounded-lg`}>
              <svg className={`w-5 h-5 ${summary.netBalance >= 0 ? 'text-blue-500' : 'text-orange-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
          <div className={`text-2xl font-bold ${summary.netBalance >= 0 ? 'text-white' : 'text-orange-400'}`}>
            {formatCurrency(summary.netBalance)}
          </div>
        </div>

        {/* Total Records */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-sm">Total Records</span>
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
          <div className="text-2xl font-bold text-white">{summary.recordCount}</div>
          <div className="text-sm text-slate-400 mt-2">Financial entries</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Monthly Trends</h3>
          <div className="space-y-4">
            {summary.monthlyTrends.map((trend: MonthlyTrend) => (
              <div key={trend.month} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">{trend.month}</span>
                  <span className={trend.net >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {formatCurrency(trend.net)}
                  </span>
                </div>
                <div className="flex gap-1 h-4">
                  <div 
                    className="bg-emerald-500/30 rounded-l"
                    style={{ 
                      width: `${Math.min(100, (trend.income / Math.max(trend.income, trend.expenses, 1)) * 50)}%` 
                    }}
                  />
                  <div 
                    className="bg-red-500/30 rounded-r"
                    style={{ 
                      width: `${Math.min(100, (trend.expenses / Math.max(trend.income, trend.expenses, 1)) * 50)}%` 
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Income: {formatCurrency(trend.income)}</span>
                  <span>Expenses: {formatCurrency(trend.expenses)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Top Spending Categories</h3>
          <div className="space-y-3">
            {summary.categoryBreakdown
              .filter(c => c.type === 'expense')
              .slice(0, 5)
              .map((category, index) => (
                <div key={`${category.category}-${index}`} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300 capitalize">{category.category}</span>
                    <span className="text-slate-400">{formatCurrency(category.total)}</span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full transition-all"
                      style={{ width: `${category.percentage}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500">{category.percentage}% of expenses</div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Transactions</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-slate-400 border-b border-slate-700">
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Description</th>
                <th className="pb-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {summary.recentTransactions.map((record) => (
                <tr key={record.id} className="border-b border-slate-700/50 hover:bg-slate-700/20">
                  <td className="py-3 text-sm text-slate-300">
                    {formatDate(record.date)}
                  </td>
                  <td className="py-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium capitalize
                      ${record.type === 'income' 
                        ? 'bg-emerald-500/10 text-emerald-400' 
                        : 'bg-red-500/10 text-red-400'
                      }`}>
                      {record.category}
                    </span>
                  </td>
                  <td className="py-3 text-sm text-slate-400">{record.description || '-'}</td>
                  <td className={`py-3 text-sm font-medium text-right
                    ${record.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {record.type === 'income' ? '+' : '-'}{formatCurrency(record.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
