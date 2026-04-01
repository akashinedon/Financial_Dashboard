/**
 * User Service
 * 
 * Handles user management operations with access control:
 * - CRUD operations for users
 * - Role management
 * - Status management
 */

import bcrypt from 'bcryptjs';
import { db } from '../store/database.js';
import { 
  UserPublic, 
  CreateUserRequest, 
  UpdateUserRequest,
  PaginatedResponse,
  PaginationParams
} from '../types/index.js';
import { validateCreateUser, validateUpdateUser } from '../utils/validation.js';
import { 
  createValidationError, 
  createNotFoundError,
  createConflictError,
  createForbiddenError
} from '../utils/errors.js';
import { 
  AuthContext, 
  toPublicUser, 
  requirePermission 
} from '../middleware/auth.js';

/**
 * Get all users (admin only)
 */
export const getUsers = (
  context: AuthContext,
  pagination: PaginationParams = {}
): PaginatedResponse<UserPublic> => {
  requirePermission(context, 'users:read');

  const { page = 1, limit = 20 } = pagination;
  const allUsers = db.getUsers();
  
  const total = allUsers.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  
  const users = allUsers
    .slice(offset, offset + limit)
    .map(toPublicUser);

  return {
    data: users,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

/**
 * Get a single user by ID
 */
export const getUserById = (
  context: AuthContext,
  userId: string
): UserPublic => {
  requirePermission(context, 'users:read');

  const user = db.getUserById(userId);
  if (!user) {
    throw createNotFoundError('User');
  }

  return toPublicUser(user);
};

/**
 * Create a new user
 */
export const createUser = (
  context: AuthContext,
  data: CreateUserRequest
): UserPublic => {
  requirePermission(context, 'users:create');

  // Validate input
  const validation = validateCreateUser(data);
  if (!validation.valid) {
    throw createValidationError(validation.errors);
  }

  // Check if email already exists
  const existingUser = db.getUserByEmail(data.email);
  if (existingUser) {
    throw createConflictError('A user with this email already exists');
  }

  // Create user
  const newUser = db.createUser({
    email: data.email.toLowerCase(),
    name: data.name,
    password: bcrypt.hashSync(data.password, 10),
    role: data.role,
    status: 'active'
  });

  return toPublicUser(newUser);
};

/**
 * Update an existing user
 */
export const updateUser = (
  context: AuthContext,
  userId: string,
  data: UpdateUserRequest
): UserPublic => {
  requirePermission(context, 'users:update');

  // Validate input
  const validation = validateUpdateUser(data);
  if (!validation.valid) {
    throw createValidationError(validation.errors);
  }

  // Check if user exists
  const existingUser = db.getUserById(userId);
  if (!existingUser) {
    throw createNotFoundError('User');
  }

  // Prevent changing own role (safety check)
  if (userId === context.user.id && data.role && data.role !== context.user.role) {
    throw createForbiddenError('You cannot change your own role');
  }

  // Prevent deactivating self
  if (userId === context.user.id && data.status === 'inactive') {
    throw createForbiddenError('You cannot deactivate your own account');
  }

  // Check email uniqueness if being changed
  if (data.email && data.email.toLowerCase() !== existingUser.email.toLowerCase()) {
    const emailUser = db.getUserByEmail(data.email);
    if (emailUser) {
      throw createConflictError('A user with this email already exists');
    }
  }

  // Update user
  const updatedUser = db.updateUser(userId, {
    ...(data.email && { email: data.email.toLowerCase() }),
    ...(data.name && { name: data.name }),
    ...(data.role && { role: data.role }),
    ...(data.status && { status: data.status })
  });

  if (!updatedUser) {
    throw createNotFoundError('User');
  }

  return toPublicUser(updatedUser);
};

/**
 * Delete a user
 */
export const deleteUser = (
  context: AuthContext,
  userId: string
): void => {
  requirePermission(context, 'users:delete');

  // Check if user exists
  const existingUser = db.getUserById(userId);
  if (!existingUser) {
    throw createNotFoundError('User');
  }

  // Prevent self-deletion
  if (userId === context.user.id) {
    throw createForbiddenError('You cannot delete your own account');
  }

  const success = db.deleteUser(userId);
  if (!success) {
    throw createNotFoundError('User');
  }
};

/**
 * Change user status (activate/deactivate)
 */
export const changeUserStatus = (
  context: AuthContext,
  userId: string,
  status: 'active' | 'inactive'
): UserPublic => {
  requirePermission(context, 'users:update');

  // Prevent self-deactivation
  if (userId === context.user.id && status === 'inactive') {
    throw createForbiddenError('You cannot deactivate your own account');
  }

  const user = db.getUserById(userId);
  if (!user) {
    throw createNotFoundError('User');
  }

  const updatedUser = db.updateUser(userId, { status });
  if (!updatedUser) {
    throw createNotFoundError('User');
  }

  return toPublicUser(updatedUser);
};

/**
 * Search users by name or email
 */
export const searchUsers = (
  context: AuthContext,
  query: string
): UserPublic[] => {
  requirePermission(context, 'users:read');

  const lowerQuery = query.toLowerCase();
  const users = db.getUsers().filter(user => 
    user.name.toLowerCase().includes(lowerQuery) ||
    user.email.toLowerCase().includes(lowerQuery)
  );

  return users.map(toPublicUser);
};
