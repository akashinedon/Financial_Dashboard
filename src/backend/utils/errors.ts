/**
 * Error Handling Utilities
 * 
 * Provides standardized error types and response formatting
 * for the API layer.
 */

import { ApiError, ApiResponse } from '../types/index.js';

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500
} as const;

// Error Codes
export const ERROR_CODES = {
  // Auth errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  
  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  
  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  
  // System errors
  INTERNAL_ERROR: 'INTERNAL_ERROR'
} as const;

// Custom API Error class
export class BackendError extends Error {
  public code: string;
  public statusCode: number;
  public details?: Record<string, string>;

  constructor(
    message: string,
    code: string,
    statusCode: number,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = 'BackendError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  toApiError(): ApiError {
    return {
      code: this.code,
      message: this.message,
      details: this.details
    };
  }
}

// Factory functions for common errors
export const createValidationError = (
  details: Record<string, string>
): BackendError => {
  return new BackendError(
    'Validation failed',
    ERROR_CODES.VALIDATION_ERROR,
    HTTP_STATUS.BAD_REQUEST,
    details
  );
};

export const createUnauthorizedError = (
  message = 'Authentication required'
): BackendError => {
  return new BackendError(
    message,
    ERROR_CODES.UNAUTHORIZED,
    HTTP_STATUS.UNAUTHORIZED
  );
};

export const createForbiddenError = (
  message = 'You do not have permission to perform this action'
): BackendError => {
  return new BackendError(
    message,
    ERROR_CODES.FORBIDDEN,
    HTTP_STATUS.FORBIDDEN
  );
};

export const createNotFoundError = (
  resource: string
): BackendError => {
  return new BackendError(
    `${resource} not found`,
    ERROR_CODES.NOT_FOUND,
    HTTP_STATUS.NOT_FOUND
  );
};

export const createConflictError = (
  message: string
): BackendError => {
  return new BackendError(
    message,
    ERROR_CODES.ALREADY_EXISTS,
    HTTP_STATUS.CONFLICT
  );
};

export const createInternalError = (
  message = 'An unexpected error occurred'
): BackendError => {
  return new BackendError(
    message,
    ERROR_CODES.INTERNAL_ERROR,
    HTTP_STATUS.INTERNAL_SERVER_ERROR
  );
};

// Response builders
export const successResponse = <T>(data: T): ApiResponse<T> => ({
  success: true,
  data
});

export const errorResponse = (error: BackendError): ApiResponse => ({
  success: false,
  error: error.toApiError()
});

// Helper to wrap async operations with error handling
export const handleServiceCall = async <T>(
  operation: () => Promise<T>
): Promise<ApiResponse<T>> => {
  try {
    const result = await operation();
    return successResponse(result);
  } catch (error) {
    if (error instanceof BackendError) {
      return { success: false, error: error.toApiError() } as ApiResponse<T>;
    }
    console.error('Unexpected error:', error);
    return { success: false, error: createInternalError().toApiError() } as ApiResponse<T>;
  }
};
