# System Architecture

## Overview

TurbineOps Lite is a full-stack application for managing wind turbine inspections, findings, and repair plans. The system implements a modern architecture with a Vue.js frontend, Node.js backend, dual database setup (PostgreSQL + MongoDB), and real-time notifications via Server-Sent Events (SSE).

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Vue 3)                        │
│                     http://localhost:5173                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Vuetify    │  │    Pinia     │  │  Vue Router  │         │
│  │  Components  │  │  State Mgmt  │  │  Navigation  │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP/GraphQL/SSE
┌────────────────────────────┴────────────────────────────────────┐
│                    Backend (Node.js/Express)                    │
│                     http://localhost:4000                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Authentication                        │   │
│  │                   JWT + bcryptjs                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ┌──────────────────┐              ┌──────────────────────┐   │
│  │   REST API       │              │   GraphQL API        │   │
│  │   Express Routes │              │   Apollo Server      │   │
│  │   /api/*         │              │   /graphql           │   │
│  └────────┬─────────┘              └──────────┬───────────┘   │
│           │                                    │               │
│           └────────────────┬───────────────────┘               │
│                            │                                   │
│  ┌─────────────────────────┴────────────────────────────────┐ │
│  │                   SSE Event Stream                        │ │
│  │                   /api/events                             │ │
│  └───────────────────────────────────────────────────────────┘ │
└────────────┬──────────────────────────────────┬────────────────┘
             │                                  │
┌────────────┴──────────────┐      ┌───────────┴──────────────┐
│   PostgreSQL (Prisma)     │      │   MongoDB                │
│   Primary Database        │      │   Ingestion Logs         │
│   :5432                   │      │   :27017                 │
│                           │      │                          │
│  • Users                  │      │  • ingestion_logs        │
│  • Turbines               │      │    - kind                │
│  • Inspections            │      │    - inspectionId        │
│  • Findings               │      │    - at                  │
│  • RepairPlans            │      │    - total               │
│                           │      │    - priority            │
└───────────────────────────┘      └──────────────────────────┘
```

## Technology Stack

### Frontend
- **Vue 3** - Progressive JavaScript framework with Composition API
- **Vuetify 3** - Material Design component library
- **Vite** - Fast build tool and dev server
- **Pinia** - State management with persistence
- **Pinia Plugin Persistedstate** - Persists auth state to localStorage
- **Vue Router** - Client-side routing with navigation guards
- **VeeValidate** - Form validation
- **Axios** - HTTP client for REST API calls
- **Pug** - Template engine for cleaner markup
- **TypeScript** - Type-safe development
- **SASS** - CSS preprocessor

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework for REST API
- **Apollo Server** - GraphQL server implementation
- **Prisma** - ORM for PostgreSQL with type safety
- **MongoDB Driver** - Native driver for MongoDB
- **TypeScript** - Type-safe development
- **dotenv-flow** - Environment-specific configuration
- **jsonwebtoken** - JWT authentication
- **bcryptjs** - Password hashing
- **Zod** - Schema validation
- **Jest + Supertest** - Testing framework

### Databases
- **PostgreSQL** - Primary relational database (via Docker)
- **MongoDB** - NoSQL database for logs (via Docker)

### DevOps
- **Docker Compose** - Container orchestration for databases
- **ESLint** - Code linting and formatting
- **Prettier** - Code formatting
- **GitHub Actions** - CI/CD pipeline

## API Architecture

### REST API (Express Routes)

The REST API handles all CRUD operations for core entities:

**Endpoints:**
- `/api/auth` - Authentication (login, current user)
- `/api/turbines` - Turbine management
- `/api/inspections` - Inspection management
- `/api/findings` - Finding management
- `/api/logs` - MongoDB log retrieval
- `/api/events` - SSE event stream
- `/api/healthz` - Health check
- `/api/docs` - Swagger UI documentation

**Features:**
- JWT authentication middleware
- Role-based authorization (ADMIN, ENGINEER, VIEWER)
- Input validation with Zod schemas
- OpenAPI/Swagger documentation

### GraphQL API (Apollo Server)

The GraphQL API is dedicated to Repair Plan operations:

**Queries:**
- `repairPlan(inspectionId)` - Get repair plan by inspection
- `repairPlans` - List all repair plans

**Mutations:**
- `generateRepairPlan(inspectionId)` - Generate/update repair plan
- `deleteRepairPlan(id)` - Delete repair plan (ADMIN only)

**Features:**
- Context-based authentication
- Role-based authorization
- Real-time SSE notifications on plan generation
- MongoDB logging for audit trail

## Authentication & Authorization

### Authentication Flow

1. User submits credentials to `/api/auth/login`
2. Backend validates credentials and generates JWT token (7-day expiry)
3. Token is stored in Pinia store and persisted to localStorage
4. Token is included in all subsequent requests via `Authorization: Bearer <token>` header
5. Backend middleware validates token and extracts user information

### Authorization Model

Three roles with hierarchical permissions:

#### ADMIN (Full Access)
- All read operations
- All create/update operations
- All delete operations (turbines, inspections, findings, repair plans)
- Access to logs

#### ENGINEER (Create/Update)
- All read operations
- Create/update turbines, inspections, findings
- Generate repair plans
- Delete findings only
- **Cannot delete**: turbines, inspections, repair plans
- Access to logs

#### VIEWER (Read-Only)
- View all entities (turbines, inspections, findings, repair plans)
- Access to logs
- No create/update/delete permissions

### Protected Resources

| Resource | GET | POST | PUT | DELETE |
|----------|-----|------|-----|--------|
| **Turbines** | All roles | ADMIN/ENGINEER | ADMIN/ENGINEER | ADMIN |
| **Inspections** | All roles | ADMIN/ENGINEER | ADMIN/ENGINEER | ADMIN |
| **Findings** | All roles | ADMIN/ENGINEER | ADMIN/ENGINEER | ADMIN/ENGINEER |
| **Repair Plans** | All roles | ADMIN/ENGINEER | N/A | ADMIN |
| **Logs** | All roles | N/A | N/A | N/A |

## Database Schema

### PostgreSQL (Primary Data)

**User**
- id (String, CUID)
- email (String, unique)
- passwordHash (String)
- name (String, optional)
- role (Enum: ADMIN, ENGINEER, VIEWER)
- createdAt (DateTime)
- updatedAt (DateTime)

**Turbine**
- id (String, CUID)
- name (String)
- manufacturer (String, optional)
- mwRating (Float, optional)
- lat (Float, optional)
- lng (Float, optional)
- createdAt (DateTime)
- updatedAt (DateTime)
- inspections (Relation → Inspection[])

**Inspection**
- id (String, CUID)
- turbineId (String, FK → Turbine)
- date (DateTime)
- inspectorName (String, optional)
- dataSource (Enum: DRONE, MANUAL, optional)
- rawPackageUrl (String, optional)
- createdAt (DateTime)
- updatedAt (DateTime)
- turbine (Relation → Turbine)
- findings (Relation → Finding[])
- repairPlan (Relation → RepairPlan, optional)
- **Unique Constraint**: turbineId + date (one inspection per turbine per day)

**Finding**
- id (String, CUID)
- inspectionId (String, FK → Inspection)
- category (Enum: BLADE_DAMAGE, LIGHTNING, EROSION, UNKNOWN)
- severity (Int, 1-10)
- estimatedCost (Float, optional)
- notes (String, optional)
- createdAt (DateTime)
- updatedAt (DateTime)
- inspection (Relation → Inspection)

**RepairPlan**
- id (String, CUID)
- inspectionId (String, FK → Inspection, unique)
- priority (Enum: LOW, MEDIUM, HIGH)
- totalEstimatedCost (Float)
- snapshotJson (Json - array of findings with adjusted severities)
- createdAt (DateTime)
- updatedAt (DateTime)
- inspection (Relation → Inspection)

### MongoDB (Logging)

**Collection: ingestion_logs**
- _id (ObjectId)
- kind (String, e.g., "PLAN_GENERATED")
- inspectionId (String)
- at (Date)
- total (Number)
- priority (String)

## Business Logic

### Finding Severity Rule

When a finding is created or updated:
- If `category === "BLADE_DAMAGE"` AND `notes` contains "crack" (case-insensitive)
- Then `severity` is automatically adjusted to minimum of 4

### Repair Plan Generation

When `generateRepairPlan` mutation is called:

1. Fetch inspection with all findings
2. Apply severity adjustment rule to all findings
3. Calculate `totalEstimatedCost` = sum of all finding costs
4. Calculate `maxSeverity` = highest severity among findings
5. Determine `priority`:
   - HIGH: maxSeverity ≥ 5
   - MEDIUM: maxSeverity 3-4
   - LOW: maxSeverity < 3
6. Store adjusted findings in `snapshotJson`
7. Upsert repair plan (create or update if exists)
8. Trigger SSE event notification
9. Create MongoDB log entry

### Inspection Uniqueness

- Only one inspection allowed per turbine per day
- Date comparison ignores time component
- Attempting to create duplicate returns 409 Conflict error

## Real-Time Features

### Server-Sent Events (SSE)

**Endpoint:** `/api/events`

**Events:**
- `ping` - Keep-alive event (sent immediately on connection)
- `plan` - Repair plan generated notification

**Flow:**
1. Frontend establishes SSE connection on app load
2. Backend maintains set of active client connections
3. When repair plan is generated, backend broadcasts to all connected clients
4. Frontend receives event and reloads repair plans
5. Connection auto-reconnects if dropped

**Implementation:**
- Uses native browser EventSource API
- Reconnects automatically on disconnect
- Store action `subscribeToRepairPlanUpdates` manages lifecycle

## State Management

### Pinia Stores

**authStore**
- User authentication state
- JWT token management
- Login/logout actions
- Persisted to localStorage

**turbinesStore**
- Turbine list and CRUD operations
- Formatted data for table display

**inspectionsStore**
- Inspection list with filtering
- Related turbine data
- CRUD operations

**findingsStore**
- Finding list with search
- Related inspection/turbine data
- CRUD operations
- Business rule validation

**repairPlansStore**
- Repair plan list
- SSE subscription management
- GraphQL mutations
- Formatted data with priority colors

### State Persistence

- Auth state persisted to localStorage
- Token automatically included in API requests
- State rehydrated on page refresh
- Logout clears all persisted data

## Routing & Navigation

### Frontend Routes

- `/` - Login page
- `/dashboard` - Main dashboard
- `/turbines` - Turbine management
- `/inspections` - Inspection management
- `/findings` - Finding management
- `/repair-plans` - Repair plan management
- `/logs` - MongoDB logs viewer

### Navigation Guards

**Global Before Guard:**
- Checks authentication status
- Redirects to login if not authenticated
- Validates token with backend

**Route-Specific Guards:**
- `beforeTurbines` - Loads turbine data before navigation
- Similar guards for other entity pages
- Prevents navigation to protected routes without auth

## Error Handling

### Backend

- **400 Bad Request** - Invalid input data, validation errors
- **401 Unauthorized** - Missing or invalid JWT token
- **403 Forbidden** - Insufficient role permissions
- **404 Not Found** - Resource doesn't exist
- **409 Conflict** - Duplicate inspection (same turbine + date)
- **503 Service Unavailable** - MongoDB not connected

### Frontend

- HTTP errors caught and logged
- User-friendly error messages
- Failed requests don't crash the app
- Validation errors displayed in forms

## Testing Strategy

### Backend Tests (Jest + Supertest)

- Unit tests for business rules
- Integration tests for API endpoints
- Database operations with test data
- Authentication and authorization tests
- GraphQL resolver tests

### Frontend Tests (Vitest)

- Component unit tests
- Store action tests
- Mock HTTP client for API calls
- JSDOM for DOM testing

## Development Workflow

### Environment Configuration

Uses `dotenv-flow` for environment-specific configs:
- `.env.example` - Default values (committed)
- `.env.development` - Development overrides
- `.env.production` - Production config
- `.env.local` - Local overrides (gitignored)

Set `NODE_ENV` to load appropriate config:
```bash
export NODE_ENV=development
```

### Hot Reloading

- **Frontend**: Vite dev server with HMR
- **Backend**: Node.js `--watch` flag for auto-restart

### Database Migrations

```bash
npm run prisma:migrate  # Create and apply migrations
npm run prisma:generate # Generate Prisma client
npm run seed           # Seed test data
```

## Security Considerations

- Passwords hashed with bcryptjs (10 rounds)
- JWT tokens expire after 7 days
- Environment variables for secrets
- SQL injection prevention via Prisma ORM
- Input validation on all endpoints
- CORS enabled for frontend origin
- Role-based access control enforced

## Performance Optimizations

- Database indexes on foreign keys
- Prisma query optimization with select/include
- SSE for efficient real-time updates (vs polling)
- Pinia state caching
- Pagination support in logs endpoint
- Efficient GraphQL resolvers

## Scalability Considerations

### Current Architecture
- Single Node.js process
- Local database containers
- In-memory SSE client tracking

### Future Enhancements
- Horizontal scaling with Redis for SSE pub/sub
- Database connection pooling
- Caching layer (Redis)
- Load balancing
- Database read replicas
- Containerized backend deployment

## API Documentation

- **REST API**: OpenAPI/Swagger at `/api/docs`
- **GraphQL**: SDL schema at `/graphql` (GraphQL Playground)
- **Testing Guide**: `docs/API_TESTING_GUIDE.md`

## Deployment

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- PostgreSQL 14+
- MongoDB 6+

### Production Checklist
- [ ] Set secure JWT_SECRET
- [ ] Configure DATABASE_URL for production PostgreSQL
- [ ] Configure MONGO_URL for production MongoDB
- [ ] Set NODE_ENV=production
- [ ] Build frontend: `cd frontend && npm run build`
- [ ] Build backend: `cd backend && npm run build`
- [ ] Run migrations: `npm run prisma:deploy`
- [ ] Start backend: `npm start`
- [ ] Serve frontend build with nginx/apache
- [ ] Enable HTTPS
- [ ] Configure CORS for production domain
- [ ] Set up monitoring and logging
- [ ] Database backups

## Monitoring & Observability

### Current Implementation
- Health check endpoint: `/api/healthz`
- MongoDB logs for audit trail
- Console logging for errors

### Recommended Additions
- Application Performance Monitoring (APM)
- Error tracking (Sentry)
- Log aggregation (ELK stack)
- Database monitoring
- API metrics and analytics

---

**Last Updated:** 2024-01-25  
**Architecture Version:** 1.0
