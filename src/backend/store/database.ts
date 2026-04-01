/**
 * In-Memory Database Store
 * 
 * This simulates a database for demonstration purposes.
 * In a real application, this would be replaced with a proper database
 * (PostgreSQL, MongoDB, SQLite, etc.)
 * 
 * Features:
 * - Persistent within session (uses localStorage for demo persistence)
 * - CRUD operations for all entities
 * - Query support with filtering
 */

import bcrypt from 'bcryptjs';
import { User, Session, FinancialRecord, Category } from '../types/index.js';

// Provide storage that works in both browser (localStorage) and Node (in-memory)
const hasLocalStorage = typeof globalThis !== 'undefined' && typeof (globalThis as any).localStorage !== 'undefined';
const memoryStore = new Map<string, string>();
const storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = hasLocalStorage
  ? (globalThis as any).localStorage
  : {
      getItem: (key: string) => memoryStore.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memoryStore.set(key, value);
      },
      removeItem: (key: string) => {
        memoryStore.delete(key);
      }
    };

interface DatabaseState {
  users: User[];
  sessions: Session[];
  records: FinancialRecord[];
}

const STORAGE_KEY = 'finance_backend_db';

// Generate unique IDs
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Initial seed data
const createSeedData = (): DatabaseState => {
  const now = new Date();
  const adminId = generateId();
  const analystId = generateId();
  const viewerId = generateId();

  const users: User[] = [
    {
      id: adminId,
      email: 'admin@finance.com',
      name: 'Admin User',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: analystId,
      email: 'analyst@finance.com',
      name: 'Analyst User',
      password: bcrypt.hashSync('analyst123', 10),
      role: 'analyst',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: viewerId,
      email: 'viewer@finance.com',
      name: 'Viewer User',
      password: bcrypt.hashSync('viewer123', 10),
      role: 'viewer',
      status: 'active',
      createdAt: now,
      updatedAt: now
    }
  ];

  // Generate sample financial records
  const records: FinancialRecord[] = [];
  
  // Generate 6 months of sample data
  for (let monthOffset = 0; monthOffset < 6; monthOffset++) {
    const baseDate = new Date();
    baseDate.setMonth(baseDate.getMonth() - monthOffset);
    
    // Add salary income
    records.push({
      id: generateId(),
      amount: 5000 + Math.random() * 1000,
      type: 'income',
      category: 'salary',
      date: new Date(baseDate.getFullYear(), baseDate.getMonth(), 1),
      description: `Monthly salary - ${baseDate.toLocaleDateString('en-US', { month: 'long' })}`,
      createdBy: adminId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    });

    // Add random income
    if (Math.random() > 0.5) {
      records.push({
        id: generateId(),
        amount: 500 + Math.random() * 2000,
        type: 'income',
        category: Math.random() > 0.5 ? 'freelance' : 'investments',
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), Math.floor(Math.random() * 28) + 1),
        description: 'Additional income',
        createdBy: adminId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null
      });
    }

    // Add expenses
    const expenseCount = 5 + Math.floor(Math.random() * 10);
    for (let i = 0; i < expenseCount; i++) {
      const expenseCategories: Category[] = ['food', 'transport', 'utilities', 'entertainment', 'healthcare', 'shopping', 'travel'];
      const category = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
      
      records.push({
        id: generateId(),
        amount: 20 + Math.random() * 500,
        type: 'expense',
        category,
        date: new Date(baseDate.getFullYear(), baseDate.getMonth(), Math.floor(Math.random() * 28) + 1),
        description: `${category.charAt(0).toUpperCase() + category.slice(1)} expense`,
        createdBy: adminId,
        createdAt: now,
        updatedAt: now,
        deletedAt: null
      });
    }
  }

  return { users, sessions: [], records };
};

// Database class
class Database {
  private state: DatabaseState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): DatabaseState {
    try {
      const stored = storage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convert date strings back to Date objects
        return {
          users: parsed.users.map((u: User) => ({
            ...u,
            createdAt: new Date(u.createdAt),
            updatedAt: new Date(u.updatedAt)
          })),
          sessions: parsed.sessions.map((s: Session) => ({
            ...s,
            expiresAt: new Date(s.expiresAt),
            createdAt: new Date(s.createdAt)
          })),
          records: parsed.records.map((r: FinancialRecord) => ({
            ...r,
            date: new Date(r.date),
            createdAt: new Date(r.createdAt),
            updatedAt: new Date(r.updatedAt),
            deletedAt: r.deletedAt ? new Date(r.deletedAt) : null
          }))
        };
      }
    } catch (e) {
      console.error('Failed to load database state:', e);
    }
    return createSeedData();
  }

  private saveState(): void {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error('Failed to save database state:', e);
    }
  }

  // Reset database to seed data
  reset(): void {
    this.state = createSeedData();
    this.saveState();
  }

  // ===== User Operations =====
  getUsers(): User[] {
    return [...this.state.users];
  }

  getUserById(id: string): User | undefined {
    return this.state.users.find(u => u.id === id);
  }

  getUserByEmail(email: string): User | undefined {
    return this.state.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  createUser(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): User {
    const newUser: User = {
      ...user,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.state.users.push(newUser);
    this.saveState();
    return newUser;
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const index = this.state.users.findIndex(u => u.id === id);
    if (index === -1) return undefined;
    
    this.state.users[index] = {
      ...this.state.users[index],
      ...updates,
      id, // Prevent ID from being changed
      updatedAt: new Date()
    };
    this.saveState();
    return this.state.users[index];
  }

  deleteUser(id: string): boolean {
    const index = this.state.users.findIndex(u => u.id === id);
    if (index === -1) return false;
    
    this.state.users.splice(index, 1);
    // Also delete user's sessions
    this.state.sessions = this.state.sessions.filter(s => s.userId !== id);
    this.saveState();
    return true;
  }

  // ===== Session Operations =====
  createSession(userId: string): Session {
    const session: Session = {
      token: generateId() + '-' + generateId(),
      userId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      createdAt: new Date()
    };
    this.state.sessions.push(session);
    this.saveState();
    return session;
  }

  getSessionByToken(token: string): Session | undefined {
    const session = this.state.sessions.find(s => s.token === token);
    if (session && new Date(session.expiresAt) < new Date()) {
      this.deleteSession(token);
      return undefined;
    }
    return session;
  }

  deleteSession(token: string): boolean {
    const index = this.state.sessions.findIndex(s => s.token === token);
    if (index === -1) return false;
    
    this.state.sessions.splice(index, 1);
    this.saveState();
    return true;
  }

  // ===== Financial Record Operations =====
  getRecords(includeDeleted = false): FinancialRecord[] {
    if (includeDeleted) {
      return [...this.state.records];
    }
    return this.state.records.filter(r => r.deletedAt === null);
  }

  getRecordById(id: string): FinancialRecord | undefined {
    return this.state.records.find(r => r.id === id && r.deletedAt === null);
  }

  createRecord(record: Omit<FinancialRecord, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>): FinancialRecord {
    const newRecord: FinancialRecord = {
      ...record,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    };
    this.state.records.push(newRecord);
    this.saveState();
    return newRecord;
  }

  updateRecord(id: string, updates: Partial<FinancialRecord>): FinancialRecord | undefined {
    const index = this.state.records.findIndex(r => r.id === id && r.deletedAt === null);
    if (index === -1) return undefined;
    
    this.state.records[index] = {
      ...this.state.records[index],
      ...updates,
      id, // Prevent ID from being changed
      updatedAt: new Date()
    };
    this.saveState();
    return this.state.records[index];
  }

  deleteRecord(id: string, soft = true): boolean {
    const index = this.state.records.findIndex(r => r.id === id);
    if (index === -1) return false;
    
    if (soft) {
      this.state.records[index].deletedAt = new Date();
    } else {
      this.state.records.splice(index, 1);
    }
    this.saveState();
    return true;
  }

  restoreRecord(id: string): FinancialRecord | undefined {
    const index = this.state.records.findIndex(r => r.id === id);
    if (index === -1) return undefined;
    
    this.state.records[index].deletedAt = null;
    this.state.records[index].updatedAt = new Date();
    this.saveState();
    return this.state.records[index];
  }
}

// Export singleton instance
export const db = new Database();
