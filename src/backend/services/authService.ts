/**
 * Authentication Service
 * 
 * Handles user authentication operations:
 * - Login/Logout
 * - Session management
 * - Password verification (simplified for demo)
 */

import bcrypt from 'bcryptjs';
import { db } from '../store/database.js';
import { LoginRequest, LoginResponse, UserPublic } from '../types/index.js';
import { validateLogin } from '../utils/validation.js';
import { 
  createValidationError, 
  createUnauthorizedError
} from '../utils/errors.js';
import { toPublicUser, authenticate as authMiddleware, AuthContext } from '../middleware/auth.js';
import { signSessionToken, verifyAuthToken } from '../utils/authToken.js';

const extractSessionId = (token: string): string => {
  const clean = token.startsWith('Bearer ') ? token.slice(7) : token;
  try {
    return verifyAuthToken(clean).sid;
  } catch {
    return clean; // support legacy unsigned tokens
  }
};

/**
 * Authenticate user with email and password
 */
export const login = (data: LoginRequest): LoginResponse => {
  // Validate input
  const validation = validateLogin(data);
  if (!validation.valid) {
    throw createValidationError(validation.errors);
  }

  // Find user by email
  const user = db.getUserByEmail(data.email);
  if (!user) {
    throw createUnauthorizedError('Invalid email or password');
  }

  // Check password (in real app, would use bcrypt)
  if (!bcrypt.compareSync(data.password, user.password)) {
    throw createUnauthorizedError('Invalid email or password');
  }

  // Check if user is active
  if (user.status !== 'active') {
    throw createUnauthorizedError('Account is inactive. Please contact an administrator.');
  }

  // Create session
  const session = db.createSession(user.id);

  const signedToken = signSessionToken(session.token, user.id);

  return {
    token: signedToken,
    user: toPublicUser(user)
  };
};

/**
 * Logout - invalidate the current session
 */
export const logout = (token: string): boolean => {
  const sessionId = extractSessionId(token);
  return db.deleteSession(sessionId);
};

/**
 * Get current authenticated user
 */
export const getCurrentUser = (token: string): UserPublic => {
  const context = authMiddleware(token);
  return context.user;
};

/**
 * Validate a token and return auth context
 */
export const validateToken = (token: string): AuthContext => {
  return authMiddleware(token);
};

/**
 * Check if a token is valid
 */
export const isTokenValid = (token: string): boolean => {
  try {
    authMiddleware(token);
    return true;
  } catch {
    return false;
  }
};

/**
 * Refresh session (extend expiration)
 * In a real app, this might issue a new token
 */
export const refreshSession = (token: string): LoginResponse => {
  const context = authMiddleware(token);
  
  // Delete old session
  logout(token);
  
  // Create new session
  const user = db.getUserById(context.user.id);
  if (!user) {
    throw createUnauthorizedError('User not found');
  }
  
  const session = db.createSession(user.id);
  
  return {
    token: signSessionToken(session.token, user.id),
    user: toPublicUser(user)
  };
};
