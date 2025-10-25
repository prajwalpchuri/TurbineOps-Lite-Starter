# Database Schema

Complete database schema documentation for TurbineOps Lite.

## Overview

TurbineOps Lite uses a **dual-database architecture**:

1. **PostgreSQL** - Primary relational database for core entities (via Prisma ORM)
2. **MongoDB** - NoSQL database for ingestion logs and audit trails

## PostgreSQL Schema (Prisma)

### Schema Definition

The complete schema is defined in `backend/prisma/schema.prisma`.

### Entity Relationship Diagram

```
┌─────────────────┐
│      User       │
│─────────────────│
│ id (PK)         │
│ email (unique)  │
│ passwordHash    │
│ name            │
│ role (enum)     │
│ createdAt       │
│ updatedAt       │
└─────────────────┘

┌─────────────────┐         1:N         ┌──────────────────┐
│    Turbine      │──────────────────────│   Inspection     │
│─────────────────│                      │──────────────────│
│ id (PK)         │◄─────┐              │ id (PK)          │
│ name            │      │              │ turbineId (FK)   │
│ manufacturer    │      │              │ date             │
│ mwRating        │      │              │ inspectorName    │
│ lat             │      │              │ dataSource       │
│ lng             │      │              │ rawPackageUrl    │
│ createdAt       │      │              │ createdAt        │
│ updatedAt       │      │              │ updatedAt        │
└─────────────────┘      │              └──────────────────┘
                         │                       │
                         │                       │ 1:N
                         │                       ▼
                         │              ┌──────────────────┐
                         │              │    Finding       │
                         │              │──────────────────│
                         │              │ id (PK)          │
                         │              │ inspectionId (FK)│
                         │              │ category (enum)  │
                         │              │ severity         │
                         │              │ estimatedCost    │
                         │              │ notes            │
                         │              │ createdAt        │
                         │              │ updatedAt        │
                         │              └──────────────────┘
                         │                       │
                         │                       │ N:1
                         │                       ▼
                         │              ┌──────────────────┐
                         └──────────────│  RepairPlan      │
                                        │──────────────────│
                                        │ id (PK)          │
                                        │ inspectionId (FK)│
                                        │ priority (enum)  │
                                        │ totalEstimatedCost│
                                        │ snapshotJson     │
                                        │ createdAt        │
                                        │ updatedAt        │
                                        └──────────────────┘
```

### Relationships

- **Turbine** 1:N **Inspection** - A turbine can have multiple inspections
- **Inspection** 1:N **Finding** - An inspection can have multiple findings
- **Inspection** 1:1 **RepairPlan** - An inspection has at most one repair plan

## Detailed Entity Schemas

### User

Stores user accounts and authentication information.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | String | PK, CUID | Unique identifier |
| `email` | String | UNIQUE, NOT NULL | User email address |
| `passwordHash` | String | NOT NULL | bcrypt hashed password |
| `name` | String | NULL | User display name |
| `role` | Role | NOT NULL, DEFAULT: VIEWER | User role (ADMIN, ENGINEER, VIEWER) |
| `createdAt` | DateTime | NOT NULL, DEFAULT: now() | Creation timestamp |
| `updatedAt` | DateTime | NOT NULL | Last update timestamp |

**Enums:**
```typescript
enum Role {
  ADMIN    // Full access to all operations
  ENGINEER // Create/Update most entities, cannot delete
  VIEWER   // Read-only access
}
```

**Indexes:**
- `email` (unique)

**Sample Data:**
```sql
INSERT INTO "User" (id, email, passwordHash, name, role)
VALUES 
  ('admin-id', 'admin@example.com', '$2a$10$...', 'Admin', 'ADMIN'),
  ('eng-id', 'eng@example.com', '$2a$10$...', 'Engineer', 'ENGINEER'),
  ('viewer-id', 'viewer@example.com', '$2a$10$...', 'Viewer', 'VIEWER');
```

### Turbine

Represents wind turbines in the system.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | String | PK, CUID | Unique identifier |
| `name` | String | NOT NULL | Turbine name/identifier |
| `manufacturer` | String | NULL | Manufacturer name |
| `mwRating` | Float | NULL | Power rating in megawatts |
| `lat` | Float | NULL | Latitude coordinate |
| `lng` | Float | NULL | Longitude coordinate |
| `createdAt` | DateTime | NOT NULL, DEFAULT: now() | Creation timestamp |
| `updatedAt` | DateTime | NOT NULL | Last update timestamp |

**Relationships:**
- Has many `Inspection` (cascade delete)

**Indexes:**
- `id` (primary key)
- `createdAt` (for sorting)

**Validation Rules:**
- `name` - Required, minimum 1 character
- `mwRating` - Must be positive if provided
- `lat` - Must be between -90 and 90 if provided
- `lng` - Must be between -180 and 180 if provided

**Sample Data:**
```sql
INSERT INTO "Turbine" (id, name, manufacturer, mwRating, lat, lng)
VALUES ('seed-turbine', 'T-1000', 'SkyGen', 2.5, 12.98, 77.59);
```

### Inspection

Represents an inspection performed on a turbine.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | String | PK, CUID | Unique identifier |
| `turbineId` | String | FK → Turbine, NOT NULL | Reference to turbine |
| `date` | DateTime | NOT NULL | Inspection date |
| `inspectorName` | String | NULL | Name of inspector |
| `dataSource` | DataSource | NULL | Source of inspection data |
| `rawPackageUrl` | String | NULL | URL to raw data package |
| `createdAt` | DateTime | NOT NULL, DEFAULT: now() | Creation timestamp |
| `updatedAt` | DateTime | NOT NULL | Last update timestamp |

**Enums:**
```typescript
enum DataSource {
  DRONE   // Drone-based inspection
  MANUAL  // Manual inspection
}
```

**Relationships:**
- Belongs to one `Turbine`
- Has many `Finding` (cascade delete)
- Has one `RepairPlan` (optional, one-to-one)

**Indexes:**
- `id` (primary key)
- `turbineId` (foreign key, for queries)
- `turbineId, date` (unique composite - one inspection per turbine per day)

**Unique Constraints:**
- `@@unique([turbineId, date])` - Prevents multiple inspections on the same turbine on the same day

**Validation Rules:**
- `turbineId` - Must reference existing turbine
- `date` - Required, any valid date format accepted (converted to DateTime)
- Time component of date is ignored for uniqueness check

**Business Rules:**
1. **Uniqueness:** Only one inspection per turbine per day
2. **Date Comparison:** Ignores time component (normalized to start of day)
3. **Conflict Handling:** Returns 409 Conflict if duplicate date attempted

**Sample Data:**
```sql
INSERT INTO "Inspection" (id, turbineId, date, inspectorName, dataSource)
VALUES ('insp-001', 'seed-turbine', '2024-01-15', 'John Doe', 'DRONE');
```

### Finding

Represents an issue/finding discovered during an inspection.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | String | PK, CUID | Unique identifier |
| `inspectionId` | String | FK → Inspection, NOT NULL | Reference to inspection |
| `category` | FindingCategory | NOT NULL | Type of finding |
| `severity` | Int | NOT NULL | Severity level (1-10) |
| `estimatedCost` | Float | NULL | Estimated repair cost |
| `notes` | String | NULL | Additional notes |
| `createdAt` | DateTime | NOT NULL, DEFAULT: now() | Creation timestamp |
| `updatedAt` | DateTime | NOT NULL | Last update timestamp |

**Enums:**
```typescript
enum FindingCategory {
  BLADE_DAMAGE // Damage to turbine blade
  LIGHTNING    // Lightning strike damage
  EROSION      // Erosion damage
  UNKNOWN      // Unknown or other
}
```

**Relationships:**
- Belongs to one `Inspection`

**Indexes:**
- `id` (primary key)
- `inspectionId` (foreign key, for queries)
- `category` (for filtering)

**Validation Rules:**
- `inspectionId` - Must reference existing inspection
- `category` - Must be one of: BLADE_DAMAGE, LIGHTNING, EROSION, UNKNOWN
- `severity` - Required, must be between 1 and 10
- `estimatedCost` - Must be positive if provided

**Business Rules:**

1. **Severity Adjustment Rule:**
   - If `category === "BLADE_DAMAGE"` AND `notes` contains "crack" (case-insensitive)
   - Then `severity` is automatically adjusted to minimum of 4
   - Applied on both create and update operations

**Example:**
```typescript
// Input
{ category: "BLADE_DAMAGE", severity: 2, notes: "Small crack detected" }

// Output (severity adjusted)
{ category: "BLADE_DAMAGE", severity: 4, notes: "Small crack detected" }
```

**Sample Data:**
```sql
INSERT INTO "Finding" (id, inspectionId, category, severity, estimatedCost, notes)
VALUES 
  ('find-001', 'insp-001', 'BLADE_DAMAGE', 4, 1500.00, 'Crack in blade tip'),
  ('find-002', 'insp-001', 'EROSION', 2, 500.00, 'Minor erosion on leading edge');
```

### RepairPlan

Represents a generated repair plan for an inspection.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | String | PK, CUID | Unique identifier |
| `inspectionId` | String | FK → Inspection, UNIQUE | Reference to inspection (1:1) |
| `priority` | Priority | NOT NULL | Calculated priority level |
| `totalEstimatedCost` | Float | NOT NULL | Sum of all finding costs |
| `snapshotJson` | Json | NULL | Snapshot of findings with adjusted severities |
| `createdAt` | DateTime | NOT NULL, DEFAULT: now() | Creation timestamp |
| `updatedAt` | DateTime | NOT NULL | Last update timestamp |

**Enums:**
```typescript
enum Priority {
  LOW    // Max severity < 3
  MEDIUM // Max severity 3-4
  HIGH   // Max severity >= 5
}
```

**Relationships:**
- Belongs to one `Inspection` (one-to-one relationship)

**Indexes:**
- `id` (primary key)
- `inspectionId` (foreign key, unique)

**Unique Constraints:**
- `inspectionId` - Only one repair plan per inspection

**Business Rules:**

1. **Generation Algorithm:**
   ```typescript
   // Step 1: Apply severity adjustment to all findings
   adjustedFindings = findings.map(f => {
     if (f.category === 'BLADE_DAMAGE' && f.notes?.includes('crack')) {
       f.severity = Math.max(4, f.severity)
     }
     return f
   })

   // Step 2: Calculate total cost
   totalEstimatedCost = adjustedFindings.reduce((sum, f) => sum + f.estimatedCost, 0)

   // Step 3: Calculate priority based on max severity
   maxSeverity = Math.max(...adjustedFindings.map(f => f.severity))
   priority = maxSeverity >= 5 ? 'HIGH' 
            : maxSeverity >= 3 ? 'MEDIUM' 
            : 'LOW'

   // Step 4: Store snapshot
   snapshotJson = adjustedFindings
   ```

2. **Upsert Behavior:**
   - If repair plan exists for inspection → update
   - If no repair plan exists → create new

3. **Side Effects:**
   - Triggers SSE event notification to all connected clients
   - Creates MongoDB log entry with kind "PLAN_GENERATED"

**Sample Data:**
```sql
INSERT INTO "RepairPlan" (id, inspectionId, priority, totalEstimatedCost, snapshotJson)
VALUES (
  'plan-001', 
  'insp-001', 
  'MEDIUM', 
  2000.00,
  '[{"id":"find-001","severity":4,"estimatedCost":1500},{"id":"find-002","severity":2,"estimatedCost":500}]'
);
```

## MongoDB Schema (NoSQL)

### Database Name
`turbineops`

### Collection: ingestion_logs

Stores audit trail of repair plan generation events.

| Field | Type | Description |
|-------|------|-------------|
| `_id` | ObjectId | MongoDB auto-generated ID |
| `kind` | String | Event type (e.g., "PLAN_GENERATED") |
| `inspectionId` | String | Reference to inspection |
| `at` | Date | Timestamp of event |
| `total` | Number | Total estimated cost |
| `priority` | String | Calculated priority (LOW/MEDIUM/HIGH) |

**Indexes:**
- `_id` (default primary key)
- Recommended: `inspectionId`, `kind`, `at` (for queries)

**Sample Document:**
```json
{
  "_id": ObjectId("65b1c2d3e4f5a6b7c8d9e0f1"),
  "kind": "PLAN_GENERATED",
  "inspectionId": "insp-001",
  "at": ISODate("2024-01-25T10:30:00Z"),
  "total": 2000.00,
  "priority": "MEDIUM"
}
```

**Query Examples:**
```javascript
// Get all logs
db.ingestion_logs.find().sort({ at: -1 })

// Get logs for specific inspection
db.ingestion_logs.find({ inspectionId: "insp-001" })

// Get logs by kind
db.ingestion_logs.find({ kind: "PLAN_GENERATED" })

// Count logs
db.ingestion_logs.countDocuments()
```

## Database Migrations

### Managing Migrations

Prisma handles migrations for PostgreSQL:

```bash
# Create new migration
npm run prisma:migrate

# Apply migrations to database
npm run prisma:deploy

# Reset database (deletes all data!)
npx prisma migrate reset

# View migration status
npx prisma migrate status
```

### Migration Files

Stored in `backend/prisma/migrations/`:
```
migrations/
├── 20240125000000_init/
│   └── migration.sql
└── migration_lock.toml
```

### Seeding

Seed script creates initial data:

```bash
npm run seed
```

Creates:
- 3 users (ADMIN, ENGINEER, VIEWER)
- 1 sample turbine

## Data Integrity

### Foreign Key Constraints

- `Inspection.turbineId` → `Turbine.id` (CASCADE DELETE)
- `Finding.inspectionId` → `Inspection.id` (CASCADE DELETE)
- `RepairPlan.inspectionId` → `Inspection.id` (CASCADE DELETE)

### Cascade Deletion Behavior

**Deleting a Turbine:**
```
DELETE Turbine
  └─> CASCADE DELETE all Inspections
      └─> CASCADE DELETE all Findings
      └─> CASCADE DELETE all RepairPlans
```

**Deleting an Inspection:**
```
DELETE Inspection
  └─> CASCADE DELETE all Findings
  └─> CASCADE DELETE RepairPlan (if exists)
```

**Deleting a Finding:**
- Only deletes the finding
- Does not affect inspection or repair plan

**Deleting a RepairPlan:**
- Only deletes the repair plan
- Does not affect inspection or findings

### Recommended Deletion Order (Manual)

For maximum control, delete in this order:

1. Delete RepairPlan (if exists)
2. Delete Findings
3. Delete Inspection
4. Delete Turbine (if no other inspections)

## Performance Considerations

### Indexes

Current indexes:
- All primary keys (automatic)
- All foreign keys (automatic)
- `User.email` (unique)
- `Inspection.turbineId, date` (unique composite)

### Query Optimization

**Efficient Queries:**
```typescript
// Use select to fetch only needed fields
prisma.turbine.findMany({
  select: { id: true, name: true }
})

// Use include for relationships
prisma.inspection.findUnique({
  where: { id },
  include: { turbine: true, findings: true }
})

// Use pagination
prisma.finding.findMany({
  take: 100,
  skip: 0,
  orderBy: { createdAt: 'desc' }
})
```

### Connection Pooling

Prisma automatically manages connection pooling. For production, consider:
- Setting `connection_limit` in DATABASE_URL
- Using PgBouncer for additional pooling

## Backup & Recovery

### PostgreSQL Backup

```bash
# Backup
docker exec turbineops-lite-starter-postgres-1 pg_dump -U app turbineops > backup.sql

# Restore
docker exec -i turbineops-lite-starter-postgres-1 psql -U app turbineops < backup.sql
```

### MongoDB Backup

```bash
# Backup
docker exec turbineops-lite-starter-mongo-1 mongodump --db turbineops --out /backup

# Restore
docker exec turbineops-lite-starter-mongo-1 mongorestore --db turbineops /backup/turbineops
```

## Database Access

### PostgreSQL CLI

```bash
# Interactive session
docker exec -it turbineops-lite-starter-postgres-1 psql -U app -d turbineops

# Run query
docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c "SELECT * FROM \"Turbine\";"
```

### MongoDB CLI

```bash
# Interactive session
docker exec -it turbineops-lite-starter-mongo-1 mongosh

# In mongosh
use turbineops
db.ingestion_logs.find().pretty()
```

## Schema Evolution

When modifying the schema:

1. Update `prisma/schema.prisma`
2. Run `npm run prisma:migrate` to create migration
3. Update TypeScript types if needed
4. Update seed script if needed
5. Update tests
6. Update API documentation

## Additional Resources

- **Prisma Documentation**: https://www.prisma.io/docs/
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **MongoDB Documentation**: https://www.mongodb.com/docs/
- **Schema File**: `backend/prisma/schema.prisma`
