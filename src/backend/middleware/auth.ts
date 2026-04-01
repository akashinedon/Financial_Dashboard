/**
 * Authentication & Authorization Middleware
 * 
 * This module provides access control functionality:
 * - Token-based authentication
 * - Role-based access control (RBAC)
 * - Permission checking
 */

import { db } from '../store/database.js';
import { User, UserPublic, Permission, ROLE_PERMISSIONS, UserRole } from '../types/index.js';
import { 
  createUnauthorizedError, 
  createForbiddenError
} from '../utils/errors.js';
import { verifyAuthToken } from '../utils/authToken.js';

// Context that gets passed to service functions
export interface AuthContext {
  user: UserPublic;
  token: string;
  permissions: Permission[];
}

// Remove password from user object
export const toPublicUser = (user: User): UserPublic => {
  const { password, ...publicUser } = user;
  return publicUser;
};

/**
 * Authenticate a request by validating the token
 * Returns the authenticated user context or throws an error
 */
export const authenticate = (token: string | null | undefined): AuthContext => {
  if (!token) {
    throw createUnauthorizedError('No authentication token provided');
  }

  // Remove 'Bearer ' prefix if present
  const cleanToken = token.startsWith('Bearer ') ? token.slice(7) : token;

  let sessionToken = cleanToken;
  let payloadUserId: string | null = null;
  try {
    const payload = verifyAuthToken(cleanToken);
    sessionToken = payload.sid;
    payloadUserId = payload.sub;
  } catch (err) {
    // Fallback for legacy unsigned tokens; validation still happens via session lookup
  }

  const session = db.getSessionByToken(sessionToken);
  if (!session) {
    throw createUnauthorizedError('Invalid or expired session');
  }

  if (payloadUserId && payloadUserId !== session.userId) {
    throw createUnauthorizedError('Session token user mismatch');
  }

  const user = db.getUserById(session.userId);
  if (!user) {
    throw createUnauthorizedError('User not found');
  }

  if (user.status !== 'active') {
    throw createForbiddenError('User account is inactive');
  }

  const permissions = ROLE_PERMISSIONS[user.role] || [];

  return {
    user: toPublicUser(user),
    token: cleanToken,
    permissions
  };
};

/**
 * Check if the authenticated user has a specific permission
 */
export const hasPermission = (context: AuthContext, permission: Permission): boolean => {
  return context.permissions.includes(permission);
};

/**
 * Require a specific permission, throws error if not present
 */
export const requirePermission = (context: AuthContext, permission: Permission): void => {
  if (!hasPermission(context, permission)) {
    throw createForbiddenError(
      `Permission denied. Required: ${permission}. Your role: ${context.user.role}`
    );
  }
};

/**
 * Require any of the specified permissions
 */
export const requireAnyPermission = (
  context: AuthContext, 
  permissions: Permission[]
): void => {
  const hasAny = permissions.some(p => hasPermission(context, p));
  if (!hasAny) {
    throw createForbiddenError(
      `Permission denied. Required one of: ${permissions.join(', ')}. Your role: ${context.user.role}`
    );
  }
};

/**
 * Require all of the specified permissions
 */
export const requireAllPermissions = (
  context: AuthContext, 
  permissions: Permission[]
): void => {
  const missingPermissions = permissions.filter(p => !hasPermission(context, p));
  if (missingPermissions.length > 0) {
    throw createForbiddenError(
      `Permission denied. Missing: ${missingPermissions.join(', ')}. Your role: ${context.user.role}`
    );
  }
};

/**
 * Check if user has a specific role
 */
export const hasRole = (context: AuthContext, role: UserRole): boolean => {
  return context.user.role === role;
};

/**
 * Check if user has any of the specified roles
 */
export const hasAnyRole = (context: AuthContext, roles: UserRole[]): boolean => {
  return roles.includes(context.user.role);
};

/**
 * Require a specific role
 */
export const requireRole = (context: AuthContext, role: UserRole): void => {
  if (!hasRole(context, role)) {
    throw createForbiddenError(
      `This action requires ${role} role. Your role: ${context.user.role}`
    );
  }
};

/**
 * Require any of the specified roles
 */
export const requireAnyRole = (context: AuthContext, roles: UserRole[]): void => {
  if (!hasAnyRole(context, roles)) {
    throw createForbiddenError(
      `This action requires one of: ${roles.join(', ')}. Your role: ${context.user.role}`
    );
  }
};

/**
 * Higher-order function to wrap a service with authentication
 */
export const withAuth = <TArgs extends unknown[], TResult>(
  fn: (context: AuthContext, ...args: TArgs) => TResult
) => {
  return (token: string | null | undefined, ...args: TArgs): TResult => {
    const context = authenticate(token);
    return fn(context, ...args);
  };
};

/**
 * Higher-order function to wrap a service with permission check
 */
export const withPermission = <TArgs extends unknown[], TResult>(
  permission: Permission,
  fn: (context: AuthContext, ...args: TArgs) => TResult
) => {
  return (token: string | null | undefined, ...args: TArgs): TResult => {
    const context = authenticate(token);
    requirePermission(context, permission);
    return fn(context, ...args);
  };
};

/**
 * Decorator-style permission checker for service methods
 */
export const checkPermission = (
  context: AuthContext,
  permission: Permission
): void => {
  requirePermission(context, permission);
};

/**
 * Get permission description for UI display
 */
export const getPermissionDescription = (permission: Permission): string => {
  const descriptions: Record<Permission, string> = {
    'users:read': 'View users',
    'users:create': 'Create users',
    'users:update': 'Update users',
    'users:delete': 'Delete users',
    'records:read': 'View financial records',
    'records:create': 'Create financial records',
    'records:update': 'Update financial records',
    'records:delete': 'Delete financial records',
    'dashboard:read': 'View dashboard',
    'insights:read': 'View insights and analytics'
  };
  return descriptions[permission] || permission;
};

/**
 * Get role description
 */
export const getRoleDescription = (role: UserRole): string => {
  const descriptions: Record<UserRole, string> = {
    viewer: 'Can only view dashboard data',
    analyst: 'Can view records and access insights',
    admin: 'Full access to manage records and users'
  };
  return descriptions[role] || role;
};
