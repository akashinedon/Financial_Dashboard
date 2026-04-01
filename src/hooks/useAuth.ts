/**
 * Authentication Hook
 * 
 * Provides authentication state and methods to React components.
 * Handles token storage and session management.
 */

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../lib/apiClient';
import { UserPublic, UserRole, Permission, ROLE_PERMISSIONS } from '../backend/types';

const TOKEN_KEY = 'finance_auth_token';

interface AuthState {
  user: UserPublic | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export const useAuth = () => {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true
  });

  // Load token from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (storedToken) {
      validateAndSetToken(storedToken);
    } else {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, []);

  const validateAndSetToken = async (token: string) => {
    const result = await apiClient.auth.getCurrentUser(token);
    if (result.success && result.data) {
      setState({
        user: result.data,
        token,
        isAuthenticated: true,
        isLoading: false
      });
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false
      });
    }
  };

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiClient.auth.login(email, password);
    if (result.success && result.data) {
      localStorage.setItem(TOKEN_KEY, result.data.token);
      setState({
        user: result.data.user,
        token: result.data.token,
        isAuthenticated: true,
        isLoading: false
      });
      return { success: true };
    }
    return { success: false, error: result.error };
  }, []);

  const logout = useCallback(async () => {
    if (state.token) {
      await apiClient.auth.logout(state.token);
    }
    localStorage.removeItem(TOKEN_KEY);
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false
    });
  }, [state.token]);

  const hasPermission = useCallback((permission: Permission): boolean => {
    if (!state.user) return false;
    const userPermissions = ROLE_PERMISSIONS[state.user.role] || [];
    return userPermissions.includes(permission);
  }, [state.user]);

  const hasRole = useCallback((role: UserRole): boolean => {
    return state.user?.role === role;
  }, [state.user]);

  const hasAnyRole = useCallback((roles: UserRole[]): boolean => {
    return state.user ? roles.includes(state.user.role) : false;
  }, [state.user]);

  return {
    ...state,
    login,
    logout,
    hasPermission,
    hasRole,
    hasAnyRole
  };
};

export default useAuth;
