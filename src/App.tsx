/**
 * Finance Dashboard Application
 * 
 * A full-stack finance management system demonstrating:
 * - Role-based access control (RBAC)
 * - RESTful API design patterns
 * - Data validation and error handling
 * - Dashboard analytics and insights
 */

import React, { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import RecordsPage from './components/RecordsPage';
import UsersPage from './components/UsersPage';
import InsightsPage from './components/InsightsPage';
import { api } from './backend/api';

type Page = 'dashboard' | 'records' | 'users' | 'insights';

const App: React.FC = () => {
  const auth = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  // Show loading state while checking authentication
  if (auth.isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!auth.isAuthenticated || !auth.user) {
    return <LoginPage onLogin={auth.login} />;
  }

  const canViewRecords = auth.hasPermission('records:read');
  const canManageRecords = auth.hasPermission('records:create');
  const canViewUsers = auth.hasPermission('users:read');
  const canViewInsights = auth.hasPermission('insights:read');

  const handleResetDb = () => {
    if (confirm('Are you sure you want to reset the database? This will restore all sample data.')) {
      api.system.resetDatabase();
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
      {/* Top Navigation */}
      <header className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <span className="text-xl font-bold text-white">Finance Dashboard</span>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => setCurrentPage('dashboard')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  currentPage === 'dashboard'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                Dashboard
              </button>

              {canViewRecords && (
                <button
                  onClick={() => setCurrentPage('records')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === 'records'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700/50'
                  }`}
                >
                  Records
                </button>
              )}

              {canViewInsights && (
                <button
                  onClick={() => setCurrentPage('insights')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === 'insights'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700/50'
                  }`}
                >
                  Insights
                </button>
              )}

              {canViewUsers && (
                <button
                  onClick={() => setCurrentPage('users')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === 'users'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700/50'
                  }`}
                >
                  Users
                </button>
              )}
            </nav>

            {/* User Menu */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-medium text-white">{auth.user.name}</div>
                  <div className="text-xs text-slate-400 capitalize">{auth.user.role}</div>
                </div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                  auth.user.role === 'admin' ? 'bg-emerald-600' :
                  auth.user.role === 'analyst' ? 'bg-blue-600' : 'bg-purple-600'
                }`}>
                  {auth.user.name.charAt(0).toUpperCase()}
                </div>
              </div>
              <button
                onClick={auth.logout}
                className="px-3 py-1.5 text-sm text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-slate-800/30 border-b border-slate-700/50 px-4 py-2 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setCurrentPage('dashboard')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
            currentPage === 'dashboard'
              ? 'bg-blue-600 text-white'
              : 'text-slate-300 bg-slate-700/50'
          }`}
        >
          Dashboard
        </button>
        {canViewRecords && (
          <button
            onClick={() => setCurrentPage('records')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              currentPage === 'records'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 bg-slate-700/50'
            }`}
          >
            Records
          </button>
        )}
        {canViewInsights && (
          <button
            onClick={() => setCurrentPage('insights')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              currentPage === 'insights'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 bg-slate-700/50'
            }`}
          >
            Insights
          </button>
        )}
        {canViewUsers && (
          <button
            onClick={() => setCurrentPage('users')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              currentPage === 'users'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 bg-slate-700/50'
            }`}
          >
            Users
          </button>
        )}
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentPage === 'dashboard' && <Dashboard userName={auth.user.name} />}
        {currentPage === 'records' && canViewRecords && (
          <RecordsPage
            canCreate={canManageRecords}
            canUpdate={auth.hasPermission('records:update')}
            canDelete={auth.hasPermission('records:delete')}
          />
        )}
        {currentPage === 'insights' && canViewInsights && <InsightsPage />}
        {currentPage === 'users' && canViewUsers && <UsersPage />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-slate-400">
              Finance Dashboard • Backend Access Control Demo
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleResetDb}
                className="text-xs text-slate-500 hover:text-slate-400 transition-colors"
              >
                Reset Database
              </button>
              <div className="text-xs text-slate-500">
                Role: <span className="capitalize text-slate-400">{auth.user.role}</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Permission Info Panel */}
      <div className="fixed bottom-4 right-4 max-w-xs">
        <details className="bg-slate-800/90 backdrop-blur rounded-lg border border-slate-700 overflow-hidden">
          <summary className="px-4 py-2 text-sm font-medium text-slate-300 cursor-pointer hover:bg-slate-700/50">
            Your Permissions
          </summary>
          <div className="px-4 py-3 border-t border-slate-700 space-y-2">
            <div className="text-xs text-slate-400">
              As a <span className="capitalize text-white font-medium">{auth.user.role}</span>, you can:
            </div>
            <ul className="text-xs text-slate-400 space-y-1">
              {auth.hasPermission('dashboard:read') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> View dashboard</li>}
              {auth.hasPermission('records:read') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> View records</li>}
              {auth.hasPermission('records:create') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> Create records</li>}
              {auth.hasPermission('records:update') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> Update records</li>}
              {auth.hasPermission('records:delete') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> Delete records</li>}
              {auth.hasPermission('insights:read') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> View insights</li>}
              {auth.hasPermission('users:read') && <li className="flex items-center gap-1"><span className="text-emerald-400">✓</span> Manage users</li>}
            </ul>
          </div>
        </details>
      </div>
    </div>
  );
};

export default App;
