/**
 * Financial Records Service
 * 
 * Handles all financial record operations with access control:
 * - CRUD operations
 * - Filtering and searching
 * - Soft delete support
 */

import { db } from '../store/database.js';
import { 
  FinancialRecord, 
  CreateRecordRequest, 
  UpdateRecordRequest,
  RecordFilters,
  PaginatedResponse,
  PaginationParams
} from '../types/index.js';
import { validateCreateRecord, validateUpdateRecord } from '../utils/validation.js';
import { 
  createValidationError, 
  createNotFoundError
} from '../utils/errors.js';
import { 
  AuthContext, 
  requirePermission,
  requireAnyPermission
} from '../middleware/auth.js';

/**
 * Apply filters to records
 */
const applyFilters = (
  records: FinancialRecord[],
  filters: RecordFilters
): FinancialRecord[] => {
  return records.filter(record => {
    // Type filter
    if (filters.type && record.type !== filters.type) {
      return false;
    }

    // Category filter
    if (filters.category && record.category !== filters.category) {
      return false;
    }

    // Date range filters
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      if (new Date(record.date) < startDate) {
        return false;
      }
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      if (new Date(record.date) > endDate) {
        return false;
      }
    }

    // Amount range filters
    if (filters.minAmount !== undefined && record.amount < filters.minAmount) {
      return false;
    }

    if (filters.maxAmount !== undefined && record.amount > filters.maxAmount) {
      return false;
    }

    // Search in description
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      if (!record.description.toLowerCase().includes(searchLower)) {
        return false;
      }
    }

    return true;
  });
};

/**
 * Sort records by date (most recent first)
 */
const sortByDate = (records: FinancialRecord[]): FinancialRecord[] => {
  return [...records].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
};

/**
 * Get all financial records with filtering and pagination
 */
export const getRecords = (
  context: AuthContext,
  filters: RecordFilters = {},
  pagination: PaginationParams = {}
): PaginatedResponse<FinancialRecord> => {
  requireAnyPermission(context, ['records:read', 'dashboard:read']);

  const { page = 1, limit = 20 } = pagination;
  
  let records = db.getRecords();
  records = applyFilters(records, filters);
  records = sortByDate(records);

  const total = records.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  
  const paginatedRecords = records.slice(offset, offset + limit);

  return {
    data: paginatedRecords,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

/**
 * Get a single record by ID
 */
export const getRecordById = (
  context: AuthContext,
  recordId: string
): FinancialRecord => {
  requirePermission(context, 'records:read');

  const record = db.getRecordById(recordId);
  if (!record) {
    throw createNotFoundError('Financial record');
  }

  return record;
};

/**
 * Create a new financial record
 */
export const createRecord = (
  context: AuthContext,
  data: CreateRecordRequest
): FinancialRecord => {
  requirePermission(context, 'records:create');

  // Validate input
  const validation = validateCreateRecord(data);
  if (!validation.valid) {
    throw createValidationError(validation.errors);
  }

  // Create record
  const newRecord = db.createRecord({
    amount: Math.round(data.amount * 100) / 100, // Round to 2 decimals
    type: data.type,
    category: data.category,
    date: new Date(data.date),
    description: data.description || '',
    createdBy: context.user.id
  });

  return newRecord;
};

/**
 * Update an existing record
 */
export const updateRecord = (
  context: AuthContext,
  recordId: string,
  data: UpdateRecordRequest
): FinancialRecord => {
  requirePermission(context, 'records:update');

  // Validate input
  const validation = validateUpdateRecord(data);
  if (!validation.valid) {
    throw createValidationError(validation.errors);
  }

  // Check if record exists
  const existingRecord = db.getRecordById(recordId);
  if (!existingRecord) {
    throw createNotFoundError('Financial record');
  }

  // Update record
  const updatedRecord = db.updateRecord(recordId, {
    ...(data.amount !== undefined && { amount: Math.round(data.amount * 100) / 100 }),
    ...(data.type && { type: data.type }),
    ...(data.category && { category: data.category }),
    ...(data.date && { date: new Date(data.date) }),
    ...(data.description !== undefined && { description: data.description })
  });

  if (!updatedRecord) {
    throw createNotFoundError('Financial record');
  }

  return updatedRecord;
};

/**
 * Delete a record (soft delete by default)
 */
export const deleteRecord = (
  context: AuthContext,
  recordId: string,
  hardDelete = false
): void => {
  requirePermission(context, 'records:delete');

  // Check if record exists
  const existingRecord = db.getRecordById(recordId);
  if (!existingRecord) {
    throw createNotFoundError('Financial record');
  }

  const success = db.deleteRecord(recordId, !hardDelete);
  if (!success) {
    throw createNotFoundError('Financial record');
  }
};

/**
 * Restore a soft-deleted record
 */
export const restoreRecord = (
  context: AuthContext,
  recordId: string
): FinancialRecord => {
  requirePermission(context, 'records:update');

  const record = db.restoreRecord(recordId);
  if (!record) {
    throw createNotFoundError('Financial record');
  }

  return record;
};

/**
 * Get records created by the current user
 */
export const getMyRecords = (
  context: AuthContext,
  filters: RecordFilters = {},
  pagination: PaginationParams = {}
): PaginatedResponse<FinancialRecord> => {
  requireAnyPermission(context, ['records:read', 'records:create']);

  const { page = 1, limit = 20 } = pagination;
  
  let records = db.getRecords().filter(r => r.createdBy === context.user.id);
  records = applyFilters(records, filters);
  records = sortByDate(records);

  const total = records.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  
  const paginatedRecords = records.slice(offset, offset + limit);

  return {
    data: paginatedRecords,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

/**
 * Bulk create records
 */
export const bulkCreateRecords = (
  context: AuthContext,
  records: CreateRecordRequest[]
): FinancialRecord[] => {
  requirePermission(context, 'records:create');

  const createdRecords: FinancialRecord[] = [];

  for (const data of records) {
    const validation = validateCreateRecord(data);
    if (!validation.valid) {
      throw createValidationError({
        ...validation.errors,
        _index: `Error in record at index ${createdRecords.length}`
      });
    }

    const newRecord = db.createRecord({
      amount: Math.round(data.amount * 100) / 100,
      type: data.type,
      category: data.category,
      date: new Date(data.date),
      description: data.description || '',
      createdBy: context.user.id
    });

    createdRecords.push(newRecord);
  }

  return createdRecords;
};
