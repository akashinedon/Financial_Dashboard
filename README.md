# Finance Data Processing and Access Control Backend

A comprehensive backend system for a finance dashboard demonstrating API design, data modeling, business logic, and role-based access control (RBAC).

## 🎯 Overview

This project implements a complete backend architecture for a finance dashboard system where different users interact with financial records based on their roles. The system demonstrates:

- **RESTful API design patterns** with consistent error handling
- **Role-based access control (RBAC)** with granular permissions
- **Data validation** and sanitization
- **Dashboard analytics** with aggregated data endpoints
- **Soft delete functionality** for data recovery
- **Pagination and filtering** for efficient data retrieval
- **Signed tokens + hashed passwords** using JWT (HS256) and bcrypt

## 🚀 Running the API server

```bash
npm install
npm run api # starts Express on http://localhost:4000
```

Environment variables:

- `PORT` (optional) – defaults to `4000`
- `JWT_SECRET` (recommended) – secret for signing auth tokens (fallback dev secret used if not set)

## 🧪 Tests

Run the minimal API/ACL tests (Vitest + Supertest):

```bash
npm test
```

## 🏗️ Architecture

```
src/backend/
├── api/
│   └── index.ts          # Unified API layer (controller layer)
├── middleware/
│   └── auth.ts           # Authentication & authorization middleware
├── services/
│   ├── authService.ts    # Authentication operations
│   ├── userService.ts    # User management
│   ├── recordService.ts  # Financial records CRUD
│   └── dashboardService.ts # Analytics & insights
├── store/
│   └── database.ts       # In-memory database with localStorage persistence
├── types/
│   └── index.ts          # TypeScript type definitions
└── utils/
    ├── validation.ts     # Input validation utilities
    └── errors.ts         # Error handling utilities
```

## 👥 User Roles & Permissions

### Role Hierarchy

| Role        | Description            | Permissions                       |
| ----------- | ---------------------- | --------------------------------- |
| **Admin**   | Full system access     | All permissions                   |
| **Analyst** | Read access + insights | View records, dashboard, insights |
| **Viewer**  | Dashboard only         | View dashboard                    |

### Permission Matrix

| Permission       | Admin | Analyst | Viewer |
| ---------------- | ----- | ------- | ------ |
| `dashboard:read` | ✅    | ✅      | ✅     |
| `records:read`   | ✅    | ✅      | ❌     |
| `records:create` | ✅    | ❌      | ❌     |
| `records:update` | ✅    | ❌      | ❌     |
| `records:delete` | ✅    | ❌      | ❌     |
| `insights:read`  | ✅    | ✅      | ❌     |
| `users:read`     | ✅    | ❌      | ❌     |
| `users:create`   | ✅    | ❌      | ❌     |
| `users:update`   | ✅    | ❌      | ❌     |
| `users:delete`   | ✅    | ❌      | ❌     |

## 🔐 Authentication

### Demo Credentials

| Role    | Email               | Password   |
| ------- | ------------------- | ---------- |
| Admin   | admin@finance.com   | admin123   |
| Analyst | analyst@finance.com | analyst123 |
| Viewer  | viewer@finance.com  | viewer123  |

### Authentication Flow

1. User submits credentials to `/api/auth/login`
2. Server validates credentials and creates a session
3. Server returns a token and user data
4. Client stores token and includes it in subsequent requests
5. Server validates token on each protected request

## 📊 API Endpoints

### Authentication

| Method | Endpoint            | Description        |
| ------ | ------------------- | ------------------ |
| POST   | `/api/auth/login`   | Authenticate user  |
| POST   | `/api/auth/logout`  | Invalidate session |
| GET    | `/api/auth/me`      | Get current user   |
| POST   | `/api/auth/refresh` | Refresh session    |

### Users (Admin only)

| Method | Endpoint                | Description    |
| ------ | ----------------------- | -------------- |
| GET    | `/api/users`            | List all users |
| GET    | `/api/users/:id`        | Get user by ID |
| POST   | `/api/users`            | Create user    |
| PUT    | `/api/users/:id`        | Update user    |
| DELETE | `/api/users/:id`        | Delete user    |
| PATCH  | `/api/users/:id/status` | Change status  |

### Financial Records

| Method | Endpoint                   | Description                 |
| ------ | -------------------------- | --------------------------- |
| GET    | `/api/records`             | List records (with filters) |
| GET    | `/api/records/:id`         | Get record by ID            |
| POST   | `/api/records`             | Create record               |
| PUT    | `/api/records/:id`         | Update record               |
| DELETE | `/api/records/:id`         | Soft delete record          |
| POST   | `/api/records/:id/restore` | Restore deleted             |
| POST   | `/api/records/bulk`        | Bulk create                 |

### Dashboard & Analytics

| Method | Endpoint                         | Description       |
| ------ | -------------------------------- | ----------------- |
| GET    | `/api/dashboard/summary`         | Complete summary  |
| GET    | `/api/dashboard/income`          | Income breakdown  |
| GET    | `/api/dashboard/expenses`        | Expense breakdown |
| GET    | `/api/dashboard/balance-history` | Balance over time |
| GET    | `/api/dashboard/insights`        | Spending insights |
| GET    | `/api/dashboard/comparison`      | Period comparison |

## 📦 Data Models

### User

```typescript
interface User {
  id: string;
  email: string;
  name: string;
  password: string;
  role: "admin" | "analyst" | "viewer";
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}
```

### Financial Record

```typescript
interface FinancialRecord {
  id: string;
  amount: number;
  type: "income" | "expense";
  category: Category;
  date: Date;
  description: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null; // Soft delete
}
```

### Categories

Income: `salary`, `freelance`, `investments`, `rental`
Expense: `food`, `transport`, `utilities`, `entertainment`, `healthcare`, `education`, `shopping`, `travel`, `other`

## ✅ Input Validation

All inputs are validated before processing:

- **Email**: Valid format required
- **Password**: Minimum 6 characters
- **Amount**: Positive number, max 1 billion
- **Date**: Valid ISO date format
- **Enums**: Must match allowed values

### Error Response Format

```typescript
{
  success: false,
  error: {
    code: 'VALIDATION_ERROR',
    message: 'Validation failed',
    details: {
      email: 'Invalid email format',
      amount: 'Amount must be greater than 0'
    }
  }
}
```

## 🔒 Access Control Implementation

Access control is implemented at multiple levels:

### 1. Authentication Middleware

```typescript
const authenticate = (token: string): AuthContext => {
  // Validate token
  // Check session expiry
  // Verify user status
  // Return auth context with permissions
};
```

### 2. Permission Checking

```typescript
const requirePermission = (
  context: AuthContext,
  permission: Permission,
): void => {
  if (!context.permissions.includes(permission)) {
    throw createForbiddenError("Permission denied");
  }
};
```

### 3. Business Logic Guards

- Users cannot delete themselves
- Users cannot change their own role
- Users cannot deactivate their own account

## 📈 Dashboard Analytics

### Summary Data

- Total income/expenses
- Net balance
- Record count
- Category breakdown with percentages
- Recent transactions
- Monthly trends

### Insights (Analyst+)

- Average daily/monthly spending
- Highest/lowest spending categories
- Savings rate calculation
- Period-over-period comparisons
- Spending recommendations

## 🗄️ Data Persistence

The system uses an in-memory database with localStorage persistence:

- **Advantages**: No setup required, works in browser
- **Persistence**: Data survives page reloads
- **Reset**: Database can be reset to seed data

In a production environment, this would be replaced with:

- PostgreSQL/MySQL for relational data
- MongoDB for document storage
- Redis for session management

## 🧪 Testing the API

You can test the backend through the UI:

1. Login with different roles to see permission differences
2. Try creating records as Viewer (should fail)
3. Try accessing Users page as Analyst (should be hidden)
4. View insights as Analyst vs Admin
5. Reset database to restore sample data

## 🎨 Design Decisions

### 1. Service Layer Pattern

Business logic is encapsulated in services, making it easy to:

- Test business logic independently
- Swap data layer implementations
- Maintain clean separation of concerns

### 2. Consistent Error Handling

All errors follow a standard format with:

- Error codes for programmatic handling
- Human-readable messages
- Detailed field-level errors for validation

### 3. Soft Delete

Financial records use soft delete to:

- Maintain audit trails
- Allow data recovery
- Support regulatory compliance

### 4. Permission-Based Access

Using permissions instead of just roles allows:

- Granular access control
- Easy role customization
- Clear security boundaries

## 📝 Assumptions Made

1. **Authentication**: Passwords hashed with bcrypt; demo credentials provided above
2. **Session Management**: Token-based with 24-hour expiry (JWT-signed tokens backed by session store)
3. **Currency**: All amounts in USD
4. **Timezone**: Dates stored in UTC
5. **Multi-tenancy**: Single-tenant system

## 🚀 Future Enhancements

- [ ] Password hashing with bcrypt
- [ ] Rate limiting
- [ ] Audit logging
- [ ] Multi-currency support
- [ ] File attachments for records
- [ ] Export functionality (CSV, PDF)
- [ ] Two-factor authentication
- [ ] API key authentication for integrations

## 📄 License

This project is for demonstration purposes as part of a backend development assessment.
