/**
 * Validation Utilities
 * 
 * Provides input validation for API requests.
 * Returns validation errors in a structured format.
 */

import { 
  CreateUserRequest, 
  UpdateUserRequest, 
  CreateRecordRequest, 
  UpdateRecordRequest,
  LoginRequest,
  UserRole,
  TransactionType,
  Category
} from '../types/index.js';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const VALID_ROLES: UserRole[] = ['admin', 'analyst', 'viewer'];
const VALID_TYPES: TransactionType[] = ['income', 'expense'];
const VALID_CATEGORIES: Category[] = [
  'salary', 'freelance', 'investments', 'rental',
  'food', 'transport', 'utilities', 'entertainment',
  'healthcare', 'education', 'shopping', 'travel', 'other'
];

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Date validation (ISO format)
const isValidDate = (dateStr: string): boolean => {
  const date = new Date(dateStr);
  return !isNaN(date.getTime());
};

export const validateLogin = (data: unknown): ValidationResult => {
  const errors: Record<string, string> = {};
  
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { _: 'Invalid request body' } };
  }

  const req = data as LoginRequest;

  if (!req.email || typeof req.email !== 'string') {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(req.email)) {
    errors.email = 'Invalid email format';
  }

  if (!req.password || typeof req.password !== 'string') {
    errors.password = 'Password is required';
  } else if (req.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateCreateUser = (data: unknown): ValidationResult => {
  const errors: Record<string, string> = {};
  
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { _: 'Invalid request body' } };
  }

  const req = data as CreateUserRequest;

  if (!req.email || typeof req.email !== 'string') {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(req.email)) {
    errors.email = 'Invalid email format';
  }

  if (!req.name || typeof req.name !== 'string') {
    errors.name = 'Name is required';
  } else if (req.name.length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (req.name.length > 100) {
    errors.name = 'Name must be less than 100 characters';
  }

  if (!req.password || typeof req.password !== 'string') {
    errors.password = 'Password is required';
  } else if (req.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  if (!req.role || typeof req.role !== 'string') {
    errors.role = 'Role is required';
  } else if (!VALID_ROLES.includes(req.role as UserRole)) {
    errors.role = `Role must be one of: ${VALID_ROLES.join(', ')}`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateUpdateUser = (data: unknown): ValidationResult => {
  const errors: Record<string, string> = {};
  
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { _: 'Invalid request body' } };
  }

  const req = data as UpdateUserRequest;

  if (req.email !== undefined) {
    if (typeof req.email !== 'string' || !EMAIL_REGEX.test(req.email)) {
      errors.email = 'Invalid email format';
    }
  }

  if (req.name !== undefined) {
    if (typeof req.name !== 'string' || req.name.length < 2) {
      errors.name = 'Name must be at least 2 characters';
    } else if (req.name.length > 100) {
      errors.name = 'Name must be less than 100 characters';
    }
  }

  if (req.role !== undefined) {
    if (!VALID_ROLES.includes(req.role as UserRole)) {
      errors.role = `Role must be one of: ${VALID_ROLES.join(', ')}`;
    }
  }

  if (req.status !== undefined) {
    if (!['active', 'inactive'].includes(req.status)) {
      errors.status = 'Status must be active or inactive';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateCreateRecord = (data: unknown): ValidationResult => {
  const errors: Record<string, string> = {};
  
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { _: 'Invalid request body' } };
  }

  const req = data as CreateRecordRequest;

  if (req.amount === undefined || req.amount === null) {
    errors.amount = 'Amount is required';
  } else if (typeof req.amount !== 'number' || isNaN(req.amount)) {
    errors.amount = 'Amount must be a valid number';
  } else if (req.amount <= 0) {
    errors.amount = 'Amount must be greater than 0';
  } else if (req.amount > 1000000000) {
    errors.amount = 'Amount exceeds maximum allowed value';
  }

  if (!req.type || typeof req.type !== 'string') {
    errors.type = 'Type is required';
  } else if (!VALID_TYPES.includes(req.type as TransactionType)) {
    errors.type = `Type must be one of: ${VALID_TYPES.join(', ')}`;
  }

  if (!req.category || typeof req.category !== 'string') {
    errors.category = 'Category is required';
  } else if (!VALID_CATEGORIES.includes(req.category as Category)) {
    errors.category = `Category must be one of: ${VALID_CATEGORIES.join(', ')}`;
  }

  if (!req.date || typeof req.date !== 'string') {
    errors.date = 'Date is required';
  } else if (!isValidDate(req.date)) {
    errors.date = 'Invalid date format';
  }

  if (req.description !== undefined && typeof req.description !== 'string') {
    errors.description = 'Description must be a string';
  } else if (req.description && req.description.length > 500) {
    errors.description = 'Description must be less than 500 characters';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};

export const validateUpdateRecord = (data: unknown): ValidationResult => {
  const errors: Record<string, string> = {};
  
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: { _: 'Invalid request body' } };
  }

  const req = data as UpdateRecordRequest;

  if (req.amount !== undefined) {
    if (typeof req.amount !== 'number' || isNaN(req.amount)) {
      errors.amount = 'Amount must be a valid number';
    } else if (req.amount <= 0) {
      errors.amount = 'Amount must be greater than 0';
    } else if (req.amount > 1000000000) {
      errors.amount = 'Amount exceeds maximum allowed value';
    }
  }

  if (req.type !== undefined) {
    if (!VALID_TYPES.includes(req.type as TransactionType)) {
      errors.type = `Type must be one of: ${VALID_TYPES.join(', ')}`;
    }
  }

  if (req.category !== undefined) {
    if (!VALID_CATEGORIES.includes(req.category as Category)) {
      errors.category = `Category must be one of: ${VALID_CATEGORIES.join(', ')}`;
    }
  }

  if (req.date !== undefined) {
    if (typeof req.date !== 'string' || !isValidDate(req.date)) {
      errors.date = 'Invalid date format';
    }
  }

  if (req.description !== undefined && typeof req.description !== 'string') {
    errors.description = 'Description must be a string';
  } else if (req.description && req.description.length > 500) {
    errors.description = 'Description must be less than 500 characters';
  }

  return { valid: Object.keys(errors).length === 0, errors };
};
