# API Testing Guide

Quick reference for testing the TurbineOps Lite APIs.

## Prerequisites

```bash
# Start the services
docker compose up -d postgres mongo

# Setup and run backend
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev
```

## Test Credentials

```
Admin:    admin@example.com / admin123     (Full access)
Engineer: eng@example.com / engineer123     (Create/Update, cannot delete)
Viewer:   viewer@example.com / viewer123    (Read-only)
```

## Role-Based Permissions Summary

| Operation | ADMIN | ENGINEER | VIEWER |
|-----------|-------|----------|--------|
| **Turbines** |
| List/View | ✅ | ✅ | ✅ |
| Create/Update | ✅ | ✅ | ❌ |
| Delete | ✅ | ❌ | ❌ |
| **Inspections** |
| List/View | ✅ | ✅ | ✅ |
| Create/Update | ✅ | ✅ | ❌ |
| Delete | ✅ | ❌ | ❌ |
| **Findings** |
| List/View | ✅ | ✅ | ✅ |
| Create/Update | ✅ | ✅ | ❌ |
| Delete | ✅ | ✅ | ❌ |
| **Repair Plans** |
| List/View | ✅ | ✅ | ✅ |
| Generate | ✅ | ✅ | ❌ |
| Delete | ✅ | ❌ | ❌ |
| **Logs** |
| View | ✅ | ✅ | ✅ |

## API Endpoints

### 1. Authentication

#### Login
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123"
  }'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "email": "admin@example.com",
    "name": "Admin",
    "role": "ADMIN"
  }
}
```

#### Get Current User
```bash
curl http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2. Turbines

#### List Turbines (Authenticated)
```bash
curl http://localhost:4000/api/turbines \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Note:** Authentication is now required for all turbine endpoints.

#### Get Single Turbine (with related inspections)
```bash
curl http://localhost:4000/api/turbines/TURBINE_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response includes all related inspections with findings and repair plans:
```json
{
  "id": "...",
  "name": "Turbine T-100",
  "manufacturer": "WindPower Inc",
  "mwRating": 2.5,
  "lat": 40.7128,
  "lng": -74.0060,
  "inspections": [
    {
      "id": "...",
      "date": "2024-01-15T10:00:00.000Z",
      "findings": [...],
      "repairPlan": {...}
    }
  ]
}
```

#### Create Turbine (ADMIN/ENGINEER)
```bash
curl -X POST http://localhost:4000/api/turbines \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "custom-turbine-id",
    "name": "Turbine T-100",
    "manufacturer": "WindPower Inc",
    "mwRating": 2.5,
    "lat": 40.7128,
    "lng": -74.0060
  }'
```

**Note:** `id` is optional. If not provided, a CUID will be auto-generated.

#### Update Turbine (ADMIN/ENGINEER)
```bash
curl -X PUT http://localhost:4000/api/turbines/TURBINE_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "mwRating": 3.0,
    "manufacturer": "Updated Manufacturer"
  }'
```

**Note:** All fields are optional. Only provided fields will be updated.

#### Delete Turbine (ADMIN only)
```bash
curl -X DELETE http://localhost:4000/api/turbines/TURBINE_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Note:** This will cascade delete all related inspections, findings, and repair plans.

### 3. Inspections

#### List Inspections with Filtering
```bash
# All inspections
curl http://localhost:4000/api/inspections \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by turbine
curl "http://localhost:4000/api/inspections?turbineId=TURBINE_ID" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by data source
curl "http://localhost:4000/api/inspections?dataSource=DRONE" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by date range
curl "http://localhost:4000/api/inspections?startDate=2024-01-01T00:00:00Z&endDate=2024-12-31T23:59:59Z" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Create Inspection (ADMIN/ENGINEER)
```bash
curl -X POST http://localhost:4000/api/inspections \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "custom-inspection-id",
    "turbineId": "TURBINE_ID",
    "date": "2024-01-15",
    "inspectorName": "John Doe",
    "dataSource": "DRONE",
    "rawPackageUrl": "https://example.com/data.zip"
  }'
```

**Notes:** 
- `id` is required (must be provided by client).
- `date` can be any valid date string format (ISO, YYYY-MM-DD, etc.).
- Creating a second inspection on the same turbine and date will return a 409 Conflict error.
- Date comparison ignores time - inspections are unique per turbine per day.

#### Update Inspection (ADMIN/ENGINEER)
```bash
curl -X PUT http://localhost:4000/api/inspections/INSPECTION_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "inspectorName": "Jane Smith"
  }'
```

#### Delete Inspection (ADMIN only)
```bash
curl -X DELETE http://localhost:4000/api/inspections/INSPECTION_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Note:** Delete the repair plan first (if exists) before deleting the inspection, otherwise you'll get a constraint error.

### 4. Findings

#### List Findings with Search
```bash
# All findings
curl http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by inspection
curl "http://localhost:4000/api/findings?inspectionId=INSPECTION_ID" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by category
curl "http://localhost:4000/api/findings?category=BLADE_DAMAGE" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Text search in notes (case-insensitive)
curl "http://localhost:4000/api/findings?search=crack" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Note:** All findings include related inspection and turbine data.

#### Get Single Finding
```bash
curl http://localhost:4000/api/findings/FINDING_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Create Finding (ADMIN/ENGINEER)
```bash
curl -X POST http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "custom-finding-id",
    "inspectionId": "INSPECTION_ID",
    "category": "BLADE_DAMAGE",
    "severity": 2,
    "estimatedCost": 1500,
    "notes": "Small crack detected in blade tip"
  }'
```

**Notes:**
- `id` is required (must be provided by client).
- `category` must be one of: `BLADE_DAMAGE`, `LIGHTNING`, `EROSION`, `UNKNOWN`.
- `severity` must be between 1-10.
- Business Rule: If category is `BLADE_DAMAGE` and notes contain "crack", severity will be automatically adjusted to minimum 4.

#### Update Finding (ADMIN/ENGINEER)
```bash
curl -X PUT http://localhost:4000/api/findings/FINDING_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "severity": 5,
    "estimatedCost": 2000,
    "notes": "Updated notes with crack information"
  }'
```

**Note:** Severity adjustment rule (BLADE_DAMAGE + "crack" → minimum severity 4) also applies on update.

#### Delete Finding (ADMIN/ENGINEER)
```bash
curl -X DELETE http://localhost:4000/api/findings/FINDING_ID \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Logs (MongoDB)

#### Get Ingestion Logs with Pagination
```bash
# Get logs with default pagination (100 records)
curl http://localhost:4000/api/logs \
  -H "Authorization: Bearer YOUR_TOKEN"

# Get logs with custom pagination
curl "http://localhost:4000/api/logs?limit=25&skip=0" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Filter by kind
curl "http://localhost:4000/api/logs?kind=PLAN_GENERATED&limit=50" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:
```json
{
  "logs": [
    {
      "_id": "...",
      "kind": "PLAN_GENERATED",
      "inspectionId": "...",
      "at": "2024-01-15T10:00:00.000Z",
      "total": 5000,
      "priority": "HIGH"
    }
  ],
  "total": 42,
  "limit": 100,
  "skip": 0
}
```

**Notes:**
- Logs are sorted by `at` (timestamp) in descending order (newest first).
- `limit` parameter controls how many logs to return (default: 100).
- `skip` parameter controls pagination offset (default: 0).
- `kind` parameter filters logs by type (e.g., `PLAN_GENERATED`).
- Logs are created automatically when repair plans are generated.

### 6. Real-time Events (SSE)

#### Subscribe to Events
```bash
curl -N http://localhost:4000/api/events
```

This will keep the connection open and stream events like:
```
event: ping
data: ok

event: plan
data: {"inspectionId":"...","at":"2024-01-15T10:00:00.000Z"}
```

## GraphQL Examples

### GraphQL Playground
Open http://localhost:4000/graphql in your browser.

**Notes:**
- GraphQL now only handles Repair Plans. All other entities (Turbines, Inspections, Findings) use REST API.
- Authentication is required for the `deleteRepairPlan` mutation. Include the JWT token in HTTP headers:
```json
{
  "Authorization": "Bearer YOUR_TOKEN"
}
```

### Query Examples

#### Get Repair Plan by Inspection ID
```graphql
query {
  repairPlan(inspectionId: "INSPECTION_ID") {
    id
    priority
    totalEstimatedCost
    inspectionId
    snapshotJson
    createdAt
  }
}
```

**Note:** `snapshotJson` contains a JSON string of all findings with adjusted severities.

#### List All Repair Plans
```graphql
query {
  repairPlans {
    id
    priority
    totalEstimatedCost
    inspectionId
    snapshotJson
    createdAt
  }
}
```

**Notes:**
- Returns all repair plans ordered by `createdAt` (descending).
- Includes inspection and turbine data via resolvers.

### Mutation Examples

#### Generate Repair Plan
```graphql
mutation {
  generateRepairPlan(inspectionId: "INSPECTION_ID") {
    id
    priority
    totalEstimatedCost
    inspectionId
    snapshotJson
    createdAt
  }
}
```

**Notes:**
- Generates or updates a repair plan for the given inspection.
- Applies severity adjustment rule: BLADE_DAMAGE + "crack" → minimum severity 4.
- Calculates priority based on max severity:
  - HIGH: severity ≥ 5
  - MEDIUM: severity 3-4
  - LOW: severity < 3
- `totalEstimatedCost` is the sum of all finding costs.
- `snapshotJson` contains all findings with adjusted severities.
- Triggers SSE event notification.
- Creates a MongoDB log entry.

#### Delete Repair Plan (ADMIN only)
```graphql
mutation {
  deleteRepairPlan(id: "REPAIR_PLAN_ID")
}
```

**Notes:**
- **Authentication required**: Must include JWT token in Authorization header.
- **ADMIN only**: Only users with ADMIN role can delete repair plans.
- Returns `true` if successful.
- This must be done before deleting the inspection.
- ENGINEER users cannot delete repair plans (will receive "Insufficient permissions" error).

## Testing Business Rules

### Test Severity Rule (BLADE_DAMAGE + crack)

1. Create an inspection:
```bash
curl -X POST http://localhost:4000/api/inspections \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-inspection-001",
    "turbineId": "TURBINE_ID",
    "date": "2024-01-20",
    "dataSource": "DRONE"
  }'
```

2. Create a finding with BLADE_DAMAGE and "crack" in notes:
```bash
curl -X POST http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-finding-001",
    "inspectionId": "test-inspection-001",
    "category": "BLADE_DAMAGE",
    "severity": 2,
    "estimatedCost": 1000,
    "notes": "Small crack detected"
  }'
```

Expected: Severity should be adjusted to 4 in the response (minimum for BLADE_DAMAGE with crack).

3. Verify the adjustment:
```bash
curl http://localhost:4000/api/findings/test-finding-001 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Should return `"severity": 4`.

### Test Priority Calculation

1. Create multiple findings with different severities:
```bash
# Low severity finding (severity 2)
curl -X POST http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "finding-low",
    "inspectionId": "INSPECTION_ID",
    "category": "EROSION",
    "severity": 2,
    "estimatedCost": 500
  }'

# Medium severity finding (severity 4)
curl -X POST http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "finding-medium",
    "inspectionId": "INSPECTION_ID",
    "category": "LIGHTNING",
    "severity": 4,
    "estimatedCost": 1500
  }'

# High severity finding (severity 8)
curl -X POST http://localhost:4000/api/findings \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "finding-high",
    "inspectionId": "INSPECTION_ID",
    "category": "BLADE_DAMAGE",
    "severity": 8,
    "estimatedCost": 5000
  }'
```

2. Generate repair plan via GraphQL:
```graphql
mutation {
  generateRepairPlan(inspectionId: "INSPECTION_ID") {
    priority           # Should be HIGH (max severity = 8 ≥ 5)
    totalEstimatedCost # Should be 7000 (sum of all costs)
    snapshotJson       # JSON string with all findings
  }
}
```

3. Check the MongoDB log:
```bash
curl http://localhost:4000/api/logs?kind=PLAN_GENERATED \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Testing Overlapping Inspections

```bash
# Create first inspection
curl -X POST http://localhost:4000/api/inspections \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "inspection-morning",
    "turbineId": "TURBINE_ID",
    "date": "2024-01-25",
    "dataSource": "DRONE"
  }'

# Try to create another on the same date (should fail with 409)
curl -X POST http://localhost:4000/api/inspections \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "inspection-afternoon",
    "turbineId": "TURBINE_ID",
    "date": "2024-01-25",
    "dataSource": "MANUAL"
  }'
```

Expected: Second request returns 409 Conflict with error message:
```json
{
  "error": "An inspection already exists for this turbine on this date",
  "existingInspectionId": "inspection-morning"
}
```

**Note:** Time is ignored - inspections are unique per turbine per day.

## Testing Authorization

### Try VIEWER creating a turbine (should fail with 403)
```bash
# Login as viewer
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"viewer@example.com","password":"viewer123"}' \
  | jq -r '.token')

# Try to create turbine
curl -X POST http://localhost:4000/api/turbines \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Turbine"}'
```

Expected: 403 Forbidden

### Try ENGINEER deleting a turbine (should fail with 403)
```bash
# Login as engineer
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"eng@example.com","password":"engineer123"}' \
  | jq -r '.token')

# Try to delete turbine
curl -X DELETE http://localhost:4000/api/turbines/TURBINE_ID \
  -H "Authorization: Bearer $TOKEN"
```

Expected: 403 Forbidden (only ADMIN can delete turbines)

### Try ENGINEER deleting a repair plan (should fail)
```bash
# Login as engineer
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"eng@example.com","password":"engineer123"}' \
  | jq -r '.token')

# Try to delete repair plan via GraphQL
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { deleteRepairPlan(id: \"REPAIR_PLAN_ID\") }"
  }'
```

Expected: GraphQL error response:
```json
{
  "errors": [
    {
      "message": "Insufficient permissions. Only ADMIN can delete repair plans."
    }
  ]
}
```

### Try deleting repair plan without authentication (should fail)
```bash
# Try to delete without token
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { deleteRepairPlan(id: \"REPAIR_PLAN_ID\") }"
  }'
```

Expected: GraphQL error response:
```json
{
  "errors": [
    {
      "message": "Authentication required"
    }
  ]
}
```

## Swagger UI

Open http://localhost:4000/api/docs for interactive API documentation.

## Run Tests

```bash
cd backend
npm test
```

This will run:
- Unit tests for business rules
- Integration tests for database operations
- All test scenarios

## MongoDB Logs

Check ingestion logs directly in MongoDB:
```bash
docker exec -it turbineops-lite-starter-mongo-1 mongosh

use turbineops
db.ingestion_logs.find().pretty()

# Filter by kind
db.ingestion_logs.find({ kind: "PLAN_GENERATED" }).pretty()

# Count logs
db.ingestion_logs.countDocuments()

# Exit
exit
```

You should see logs for each repair plan generation with fields:
- `kind`: "PLAN_GENERATED"
- `inspectionId`: The inspection ID
- `at`: Timestamp
- `total`: Total estimated cost
- `priority`: Calculated priority (LOW/MEDIUM/HIGH)

## Common Issues

### 401 Unauthorized
- Token expired (7 days)
- Invalid token
- Missing Authorization header

### 403 Forbidden
- Insufficient permissions for role
- Check role requirements:
  - **ADMIN**: Full access (all operations)
  - **ENGINEER**: Create/Read/Update (cannot delete turbines, inspections, or repair plans)
  - **VIEWER**: Read-only access

### 409 Conflict
- Overlapping inspection (same turbine + date)
- Check existing inspections first

### 404 Not Found
- Invalid ID
- Resource was deleted
- Check ID format (should be CUID or your custom ID)

### 400 Bad Request
- Invalid input data
- Check required fields
- Verify enum values (DRONE/MANUAL, BLADE_DAMAGE/LIGHTNING/EROSION/UNKNOWN, LOW/MEDIUM/HIGH)
- Ensure severity is between 1-10
- Ensure `id` field is provided for create operations

### 503 Service Unavailable
- MongoDB is not connected (for `/api/logs` endpoint)
- Check that MongoDB container is running

## Tips

1. Save your token to a variable:
```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  | jq -r '.token')

# Use in subsequent requests
curl http://localhost:4000/api/inspections \
  -H "Authorization: Bearer $TOKEN"
```

2. Use jq for JSON parsing:
```bash
# Extract ID from response
TURBINE_ID=$(curl -s http://localhost:4000/api/turbines \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

# Pretty print JSON
curl http://localhost:4000/api/findings \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

3. Test SSE in browser console:
```javascript
const eventSource = new EventSource('http://localhost:4000/api/events');
eventSource.addEventListener('plan', (event) => {
  console.log('Plan generated:', JSON.parse(event.data));
});
eventSource.addEventListener('ping', () => {
  console.log('Connection alive');
});
```

4. Full workflow example:
```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  | jq -r '.token')

# Get first turbine
TURBINE_ID=$(curl -s http://localhost:4000/api/turbines \
  -H "Authorization: Bearer $TOKEN" | jq -r '.[0].id')

# Create inspection
curl -X POST http://localhost:4000/api/inspections \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"inspection-$(date +%s)\",
    \"turbineId\": \"$TURBINE_ID\",
    \"date\": \"$(date +%Y-%m-%d)\",
    \"dataSource\": \"DRONE\"
  }" | jq '.'
```

5. Testing deletion order:
```bash
# To delete an inspection with a repair plan:
# 1. First delete the repair plan via GraphQL (ADMIN only)
# 2. Then delete findings via REST API (ADMIN/ENGINEER)
# 3. Finally delete inspection via REST API (ADMIN only)

# Example:
# Login as ADMIN
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  | jq -r '.token')

# 1. Delete repair plan
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { deleteRepairPlan(id: \"REPAIR_PLAN_ID\") }"
  }'

# 2. Delete findings
curl -X DELETE http://localhost:4000/api/findings/FINDING_ID \
  -H "Authorization: Bearer $TOKEN"

# 3. Delete inspection
curl -X DELETE http://localhost:4000/api/inspections/INSPECTION_ID \
  -H "Authorization: Bearer $TOKEN"
```








