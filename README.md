# Finance Data Processing and Access Control Backend

A RESTful backend API for financial data management with role-based access control.
Built for the **Zorvyn FinTech Backend Developer Intern Assessment**.

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Runtime | Node.js v20+ | Non-blocking I/O, ideal for API servers |
| Framework | Express.js | Minimal, unopinionated, industry standard |
| ORM | Prisma | Type-safe queries, schema-first migrations |
| Database | SQLite | Zero-setup, reviewer-friendly |
| Auth | JSON Web Tokens | Stateless, scalable, industry standard |
| Validation | Zod | Schema-based, descriptive error messages |
| Password | bcryptjs | Secure one-way hashing with salt rounds |

---

## Quick Start

```bash
# 1. Clone and install
git clone <your-repo-url>
cd finance-backend
npm install

# 2. Set up environment
cp .env.example .env
# Open .env and set JWT_SECRET to any long random string

# 3. Run database migrations (creates prisma/dev.db)
npx prisma migrate dev --name init

# 4. Seed demo data (creates 3 users + 4 accounts + 6 months of transactions)
npm run db:seed

# 5. Start the server
npm run dev
```

The server runs at **http://localhost:3000**

---

## Demo Credentials (after seeding)

| Email | Password | Role |
|---|---|---|
| admin@zorvyn.com | password123 | ADMIN |
| analyst@zorvyn.com | password123 | ANALYST |
| viewer@zorvyn.com | password123 | VIEWER |

**How to authenticate:**
1. `POST /api/auth/login` with email + password
2. Copy the `token` from the response
3. Send it in every subsequent request as: `Authorization: Bearer <token>`

---

## Project Structure

```
finance-backend/
├── prisma/
│   ├── schema.prisma       ← Database schema (single source of truth)
│   └── seed.js             ← Demo data seed script
├── src/
│   ├── config/
│   │   └── permissions.js  ← Central RBAC permissions matrix
│   ├── routes/             ← URL definitions (no logic here)
│   ├── controllers/        ← HTTP layer (parse request, send response)
│   ├── services/           ← Business logic (all real thinking lives here)
│   ├── middlewares/
│   │   ├── auth.middleware.js   ← JWT verification
│   │   └── role.middleware.js   ← Permission enforcement
│   ├── validators/         ← Zod input validation schemas
│   └── utils/
│       └── apiResponse.js  ← Standardized response envelope
├── server.js               ← Entry point (starts HTTP server)
└── requests.http           ← Ready-to-use API test file (VS Code REST Client)
```

---

## Role-Based Access Control

Roles are defined in `src/config/permissions.js` — a single source of truth.

### Roles

| Role | Description |
|---|---|
| **ADMIN** | Full access. Manage users, accounts, transactions, and view analytics. |
| **ANALYST** | Create and manage own records. View all accounts/transactions. Access dashboard. |
| **VIEWER** | Read-only. Access to dashboard and financial summaries only. |

### Permissions Matrix

| Action | ADMIN | ANALYST | VIEWER |
|---|:---:|:---:|:---:|
| Register users with specific roles | ✅ | ❌ | ❌ |
| List / view all users | ✅ | ❌ | ❌ |
| Update user roles | ✅ | ❌ | ❌ |
| Deactivate / reactivate users | ✅ | ❌ | ❌ |
| Create accounts | ✅ | ✅ | ❌ |
| View accounts | ✅ | ✅ | ✅ |
| Update accounts | ✅ | Own only | ❌ |
| Delete accounts | ✅ | ❌ | ❌ |
| Create transactions | ✅ | ✅ | ❌ |
| View transactions | ✅ | ✅ | ✅ |
| Update transactions | ✅ | Own only | ❌ |
| Delete transactions | ✅ | ❌ | ❌ |
| View dashboard & analytics | ✅ | ✅ | ✅ |

---

## API Reference

### Base URL
```
http://localhost:3000
```

### Response Format
Every response follows this uniform envelope:
```json
{
  "success": true | false,
  "message": "Human-readable description",
  "data": { ... } | null
}
```

---

### Authentication  `POST /api/auth/...`

#### Register (public — creates Viewer)
```
POST /api/auth/register
Body: { name, email, password }
```

#### Register with role (Admin only)
```
POST /api/auth/admin/register
Headers: Authorization: Bearer <token>
Body: { name, email, password, role: "ANALYST" | "ADMIN" | "VIEWER" }
```

#### Login
```
POST /api/auth/login
Body: { email, password }
Returns: { token, expiresIn, user: { id, name, email, role } }
```

#### My Profile
```
GET /api/auth/me
Headers: Authorization: Bearer <token>
```

---

### User Management  `GET|PUT|PATCH /api/users/...`
*All routes require ADMIN role.*

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List users. Filters: `?role=ANALYST&isActive=true&search=name` |
| GET | `/api/users/:id` | Get single user |
| PUT | `/api/users/:id` | Update name or role |
| PATCH | `/api/users/:id/deactivate` | Soft-deactivate user |
| PATCH | `/api/users/:id/reactivate` | Reactivate user |

---

### Accounts  `POST|GET|PUT|DELETE /api/accounts/...`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/accounts` | ADMIN, ANALYST | Create account |
| GET | `/api/accounts` | All roles | List active accounts. Filters: `?type=ASSET&page=1&limit=10` |
| GET | `/api/accounts/:id` | All roles | Get account with computed balance + recent transactions |
| PUT | `/api/accounts/:id` | ADMIN (any), ANALYST (own) | Update name/description |
| DELETE | `/api/accounts/:id` | ADMIN | Smart delete (soft if has transactions, hard if empty) |
| PATCH | `/api/accounts/:id/reactivate` | ADMIN | Reactivate deactivated account |

**Account Types:** `ASSET` | `LIABILITY` | `INCOME` | `EXPENSE`

---

### Transactions  `POST|GET|PUT|DELETE /api/transactions/...`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/transactions` | ADMIN, ANALYST | Create transaction |
| GET | `/api/transactions` | All roles | List transactions with filters |
| GET | `/api/transactions/:id` | All roles | Get single transaction |
| PUT | `/api/transactions/:id` | ADMIN (any), ANALYST (own) | Update category/description/date |
| DELETE | `/api/transactions/:id` | ADMIN | Soft delete (preserved for audit) |

**Supported query filters:**
| Param | Example | Description |
|---|---|---|
| `type` | `?type=DEBIT` | Filter by CREDIT or DEBIT |
| `category` | `?category=Rent` | Partial match on category |
| `accountId` | `?accountId=1` | Filter by account |
| `startDate` | `?startDate=2026-01-01T00:00:00Z` | Date range start |
| `endDate` | `?endDate=2026-04-30T00:00:00Z` | Date range end |
| `search` | `?search=salary` | Search category + description |
| `sortBy` | `?sortBy=amount` | Sort field: `date`, `amount`, `createdAt` |
| `sortOrder` | `?sortOrder=asc` | `asc` or `desc` (default: `desc`) |
| `page` | `?page=2` | Page number |
| `limit` | `?limit=20` | Items per page |

---

### Dashboard  `GET /api/dashboard/...`
*Accessible by ALL roles.*

| Endpoint | Description |
|---|---|
| `GET /api/dashboard` | Full dashboard: summary + categories + trends + activity + accounts |
| `GET /api/dashboard/summary` | Totals: income, expense, net balance, transaction count |
| `GET /api/dashboard/categories` | Category-wise breakdown. Params: `?type=DEBIT&months=3` |
| `GET /api/dashboard/trends` | Monthly income vs expense trend. Params: `?months=6` |
| `GET /api/dashboard/recent` | Recent activity feed. Params: `?limit=10` |
| `GET /api/dashboard/accounts` | Account-wise balance summary |

**Sample response for `GET /api/dashboard/summary`:**
```json
{
  "success": true,
  "data": {
    "totalIncome": 595000,
    "totalExpense": 519200,
    "netBalance": 75800,
    "netStatus": "SURPLUS",
    "totalTransactions": 42,
    "totalAccounts": 4
  }
}
```

---

### Roles Reference  `GET /api/roles`
*Public — no auth required.*

Returns the permissions matrix for all roles. Useful for frontend applications.

---

## Database Schema

```
User
├── id, name, email, password (hashed), role, isActive
├── → has many Accounts
└── → has many Transactions (created)

Account
├── id, name, type, description, currency, isActive
├── → belongs to User (owner)
└── → has many Transactions
    └── Balance = computed from transactions (always accurate)

Transaction
├── id, amount, type, category, description, date, isDeleted
├── → belongs to Account
└── → belongs to User (createdBy)
```

---

## Key Design Decisions

**1. Computed account balance vs stored balance**
Account balance is computed fresh from transactions each time it is requested (`SUM(CREDIT) - SUM(DEBIT)`). A stored balance can go out of sync if transactions are deleted or updated. Computed balance is always correct.

**2. Soft delete for transactions**
Financial records are never hard-deleted. Setting `isDeleted = true` preserves audit history. This is how real financial systems (banking, ERP software) work. Hard deletion of financial records can violate accounting standards.

**3. Smart account deletion**
When deleting an account: if it has transactions, it is deactivated (soft delete) to preserve the records. If it has no transactions, it is permanently removed. This is explained clearly in the API response.

**4. Amount and type are immutable after creation**
Once a transaction is created, its `amount` and `type` cannot be changed. Changing the amount of a historical transaction would corrupt financial reports. If an error was made, the correct approach is soft-delete and recreate.

**5. Central permissions config**
All role permissions are defined in one file (`src/config/permissions.js`). Adding a new role or modifying permissions requires changing only one file instead of hunting through every route and service.

**6. Role hierarchy at registration**
Public self-registration always creates a VIEWER (least privilege). Only an authenticated Admin can create Analysts or Admins. This prevents privilege escalation.

---

## Optional Enhancements Implemented

- ✅ JWT authentication (login/token flow)
- ✅ Pagination on all listing endpoints
- ✅ Search and filtering (transactions by date, category, type)
- ✅ Soft delete (transactions and accounts)
- ✅ Seed script for demo data
- ✅ Self-documenting `/api/roles` endpoint

---

## Available npm Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start server with auto-reload (development) |
| `npm start` | Start server (production) |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio (visual database browser) |
| `npm run db:reset` | Reset database and re-seed |

---

## Assumptions

1. A single database instance is sufficient for this assessment (SQLite).
2. Currency is stored as a string code (INR, USD) rather than enforcing conversion — out of scope for this assessment.
3. Account balance is always recomputed from transactions. There is no cached/stored balance field.
4. Soft-deleted transactions are excluded from all balance calculations and listings.
5. An Admin cannot remove their own admin role (prevents accidental system lockout).
6. The last active Admin cannot be deactivated (prevents full system lockout).

---

## What I Would Add With More Time

- **Rate limiting** on the login endpoint to prevent brute force attacks (`express-rate-limit`)
- **Integration tests** using Jest + Supertest for all API routes
- **Swagger/OpenAPI documentation** auto-generated from route definitions
- **Refresh token** mechanism so users are not logged out after 24h
- **Structured logging** with Winston (log levels, request IDs, timestamps)
- **Docker setup** for consistent deployment environments
- **PostgreSQL migration** for production (SQLite is single-writer, not suited for concurrent users)
