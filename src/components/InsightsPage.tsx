/**
 * Insights Page
 * 
 * Advanced analytics and insights for analysts and admins.
 */

import React, { useEffect, useState } from 'react';
import { useDashboard } from '../hooks/useApi';

interface Insights {
  avgDailySpending: number;
  avgMonthlySpending: number;
  highestSpendingCategory: string;
  lowestSpendingCategory: string;
  savingsRate: number;
}

interface Comparison {
  currentPeriod: { income: number; expenses: number; net: number };
  previousPeriod: { income: number; expenses: number; net: number };
  change: { income: number; expenses: number; net: number };
}

interface BalancePoint {
  date: string;
  balance: number;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const InsightsPage: React.FC = () => {
  const dashboardApi = useDashboard();
  const [insights, setInsights] = useState<Insights | null>(null);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [balanceHistory, setBalanceHistory] = useState<BalancePoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [insightsResult, comparisonResult, historyResult] = await Promise.all([
        dashboardApi.getInsights(),
        dashboardApi.getPeriodComparison(30),
        dashboardApi.getBalanceHistory(30)
      ]);

      if (insightsResult.success && insightsResult.data) {
        setInsights(insightsResult.data);
      }
      if (comparisonResult.success && comparisonResult.data) {
        setComparison(comparisonResult.data);
      }
      if (historyResult.success && historyResult.data) {
        setBalanceHistory(historyResult.data);
      }
    } catch (e) {
      setError('Failed to load insights data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-400 py-8">
        <p>{error}</p>
        <button 
          onClick={loadData}
          className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  const maxBalance = Math.max(...balanceHistory.map(p => Math.abs(p.balance)), 1);
  const minBalance = Math.min(...balanceHistory.map(p => p.balance), 0);
  const range = maxBalance - minBalance || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Financial Insights</h1>
        <p className="text-slate-400">Advanced analytics and spending patterns</p>
      </div>

      {/* Key Metrics */}
      {insights && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
            <div className="text-sm text-slate-400 mb-1">Avg Daily Spending</div>
            <div className="text-2xl font-bold text-white">{formatCurrency(insights.avgDailySpending)}</div>
          </div>
          <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
            <div className="text-sm text-slate-400 mb-1">Avg Monthly Spending</div>
            <div className="text-2xl font-bold text-white">{formatCurrency(insights.avgMonthlySpending)}</div>
          </div>
          <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
            <div className="text-sm text-slate-400 mb-1">Top Expense Category</div>
            <div className="text-2xl font-bold text-orange-400 capitalize">{insights.highestSpendingCategory}</div>
          </div>
          <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
            <div className="text-sm text-slate-400 mb-1">Lowest Expense Category</div>
            <div className="text-2xl font-bold text-emerald-400 capitalize">{insights.lowestSpendingCategory}</div>
          </div>
          <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
            <div className="text-sm text-slate-400 mb-1">Savings Rate</div>
            <div className={`text-2xl font-bold ${insights.savingsRate >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {insights.savingsRate}%
            </div>
          </div>
        </div>
      )}

      {/* Period Comparison */}
      {comparison && (
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <h3 className="text-lg font-semibold text-white mb-4">30-Day Period Comparison</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Income Comparison */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Income</span>
                <span className={`text-sm px-2 py-0.5 rounded ${
                  comparison.change.income >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {comparison.change.income >= 0 ? '↑' : '↓'} {Math.abs(comparison.change.income)}%
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Current Period</span>
                  <span className="text-emerald-400 font-medium">{formatCurrency(comparison.currentPeriod.income)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Previous Period</span>
                  <span className="text-slate-400">{formatCurrency(comparison.previousPeriod.income)}</span>
                </div>
              </div>
            </div>

            {/* Expenses Comparison */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Expenses</span>
                <span className={`text-sm px-2 py-0.5 rounded ${
                  comparison.change.expenses <= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {comparison.change.expenses >= 0 ? '↑' : '↓'} {Math.abs(comparison.change.expenses)}%
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Current Period</span>
                  <span className="text-red-400 font-medium">{formatCurrency(comparison.currentPeriod.expenses)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Previous Period</span>
                  <span className="text-slate-400">{formatCurrency(comparison.previousPeriod.expenses)}</span>
                </div>
              </div>
            </div>

            {/* Net Comparison */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Net Balance</span>
                <span className={`text-sm px-2 py-0.5 rounded ${
                  comparison.change.net >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {comparison.change.net >= 0 ? '↑' : '↓'} {Math.abs(comparison.change.net)}%
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Current Period</span>
                  <span className={`font-medium ${comparison.currentPeriod.net >= 0 ? 'text-blue-400' : 'text-orange-400'}`}>
                    {formatCurrency(comparison.currentPeriod.net)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Previous Period</span>
                  <span className="text-slate-400">{formatCurrency(comparison.previousPeriod.net)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Balance History Chart */}
      {balanceHistory.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Balance History (Last 30 Days)</h3>
          <div className="h-64 relative">
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 bottom-6 w-16 flex flex-col justify-between text-xs text-slate-500">
              <span>{formatCurrency(maxBalance)}</span>
              <span>{formatCurrency((maxBalance + minBalance) / 2)}</span>
              <span>{formatCurrency(minBalance)}</span>
            </div>
            
            {/* Chart area */}
            <div className="ml-16 h-full relative">
              {/* Zero line */}
              {minBalance < 0 && (
                <div 
                  className="absolute left-0 right-0 border-t border-dashed border-slate-600"
                  style={{ top: `${((maxBalance) / range) * 100}%` }}
                />
              )}
              
              {/* Bars */}
              <div className="absolute inset-0 flex items-end justify-between gap-px pb-6">
                {balanceHistory.map((point) => {
                  const height = Math.abs(point.balance) / range * 100;
                  const isNegative = point.balance < 0;
                  const bottomOffset = isNegative ? 0 : ((Math.abs(minBalance)) / range) * 100;
                  
                  return (
                    <div 
                      key={point.date} 
                      className="flex-1 relative group"
                      style={{ height: '100%' }}
                    >
                      <div
                        className={`absolute left-0 right-0 rounded-t transition-all ${
                          isNegative ? 'bg-red-500/50' : 'bg-blue-500/50'
                        } group-hover:${isNegative ? 'bg-red-500/70' : 'bg-blue-500/70'}`}
                        style={{ 
                          height: `${height}%`,
                          bottom: `${bottomOffset}%`
                        }}
                      />
                      
                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                        <div className="bg-slate-700 rounded px-2 py-1 text-xs whitespace-nowrap">
                          <div className="text-slate-300">{point.date}</div>
                          <div className={isNegative ? 'text-red-400' : 'text-blue-400'}>
                            {formatCurrency(point.balance)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* X-axis labels */}
              <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-slate-500">
                <span>{balanceHistory[0]?.date.slice(5)}</span>
                <span>{balanceHistory[Math.floor(balanceHistory.length / 2)]?.date.slice(5)}</span>
                <span>{balanceHistory[balanceHistory.length - 1]?.date.slice(5)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tips & Recommendations */}
      {insights && (
        <div className="bg-slate-800/50 backdrop-blur rounded-xl border border-slate-700/50 p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Recommendations</h3>
          <div className="space-y-3">
            {insights.savingsRate < 20 && (
              <div className="flex items-start gap-3 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <svg className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <div className="text-orange-400 font-medium">Low Savings Rate</div>
                  <div className="text-sm text-slate-400">
                    Your savings rate is {insights.savingsRate}%. Consider reducing spending in your highest expense category ({insights.highestSpendingCategory}) to improve savings.
                  </div>
                </div>
              </div>
            )}

            {insights.savingsRate >= 20 && (
              <div className="flex items-start gap-3 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                <svg className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <div className="text-emerald-400 font-medium">Healthy Savings Rate</div>
                  <div className="text-sm text-slate-400">
                    Great job! Your savings rate of {insights.savingsRate}% is above the recommended 20% threshold.
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <svg className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <div className="text-blue-400 font-medium">Spending Pattern</div>
                <div className="text-sm text-slate-400">
                  You spend an average of {formatCurrency(insights.avgDailySpending)} per day. Your highest spending category is <span className="capitalize">{insights.highestSpendingCategory}</span>.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InsightsPage;
