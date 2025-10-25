# API Documentation

TurbineOps Lite provides both REST and GraphQL APIs for flexible integration.

## REST API (OpenAPI/Swagger)

### Access Points

- **Swagger UI**: http://localhost:4000/api/docs
- **Specification**: `backend/openapi.yaml`
- **Base URL**: http://localhost:4000/api

### Available Endpoints

#### Authentication
- `POST /api/auth/login` - User login (returns JWT token)
- `GET /api/auth/me` - Get current user info (authenticated)

#### Turbines
- `GET /api/turbines` - List all turbines (authenticated)
- `GET /api/turbines/:id` - Get turbine with related inspections (authenticated)
- `POST /api/turbines` - Create turbine (ADMIN/ENGINEER)
- `PUT /api/turbines/:id` - Update turbine (ADMIN/ENGINEER)
- `DELETE /api/turbines/:id` - Delete turbine (ADMIN only)

#### Inspections
- `GET /api/inspections` - List inspections with filtering (authenticated)
  - Query params: `turbineId`, `dataSource`, `startDate`, `endDate`
- `GET /api/inspections/:id` - Get inspection details (authenticated)
- `POST /api/inspections` - Create inspection (ADMIN/ENGINEER)
- `PUT /api/inspections/:id` - Update inspection (ADMIN/ENGINEER)
- `DELETE /api/inspections/:id` - Delete inspection (ADMIN only)

#### Findings
- `GET /api/findings` - List findings with search (authenticated)
  - Query params: `inspectionId`, `category`, `search`
- `GET /api/findings/:id` - Get finding details (authenticated)
- `POST /api/findings` - Create finding (ADMIN/ENGINEER)
- `PUT /api/findings/:id` - Update finding (ADMIN/ENGINEER)
- `DELETE /api/findings/:id` - Delete finding (ADMIN/ENGINEER)

#### Logs
- `GET /api/logs` - Get MongoDB ingestion logs (authenticated)
  - Query params: `limit`, `skip`, `kind`

#### Real-time
- `GET /api/events` - Server-Sent Events stream (no auth required)

#### Health
- `GET /api/healthz` - Health check endpoint

### Authentication

All endpoints (except `/api/healthz` and `/api/events`) require JWT authentication:

```bash
Authorization: Bearer <your_jwt_token>
```

Get token from `/api/auth/login`:
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

### Response Formats

**Success (200/201):**
```json
{
  "id": "clx...",
  "name": "Turbine T-100",
  "manufacturer": "WindPower Inc"
}
```

**Error (4xx/5xx):**
```json
{
  "error": "Error message description"
}
```

## GraphQL API (Apollo Server)

### Access Points

- **GraphQL Playground**: http://localhost:4000/graphql
- **Schema (SDL)**: `backend/src/graphql/schema.graphql`
- **Endpoint**: http://localhost:4000/graphql

### Schema Overview

The GraphQL API is dedicated to **Repair Plan** operations only. All other entities (Turbines, Inspections, Findings) use the REST API.

#### Types

```graphql
enum Priority {
  LOW
  MEDIUM
  HIGH
}

type RepairPlan {
  id: ID!
  priority: Priority!
  totalEstimatedCost: Float!
  inspectionId: ID!
  snapshotJson: String
  createdAt: String!
}
```

#### Queries

```graphql
type Query {
  # Get all repair plans (includes inspection and turbine data)
  repairPlans: [RepairPlan!]!
  
  # Get repair plan for a specific inspection
  repairPlan(inspectionId: ID!): RepairPlan
}
```

#### Mutations

```graphql
type Mutation {
  # Generate or update repair plan for an inspection
  # Triggers SSE event and creates MongoDB log
  generateRepairPlan(inspectionId: ID!): RepairPlan!
  
  # Delete repair plan (ADMIN only, requires authentication)
  deleteRepairPlan(id: ID!): Boolean!
}
```

### Example Queries

#### Get All Repair Plans
```graphql
query GetAllRepairPlans {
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

#### Get Repair Plan by Inspection
```graphql
query GetRepairPlan($inspectionId: ID!) {
  repairPlan(inspectionId: $inspectionId) {
    id
    priority
    totalEstimatedCost
    snapshotJson
    createdAt
  }
}
```

**Variables:**
```json
{
  "inspectionId": "clx..."
}
```

### Example Mutations

#### Generate Repair Plan
```graphql
mutation GenerateRepairPlan($inspectionId: ID!) {
  generateRepairPlan(inspectionId: $inspectionId) {
    id
    priority
    totalEstimatedCost
    snapshotJson
    createdAt
  }
}
```

**Variables:**
```json
{
  "inspectionId": "clx..."
}
```

**What it does:**
1. Fetches inspection with all findings
2. Applies severity adjustment rule (BLADE_DAMAGE + "crack" → min severity 4)
3. Calculates total cost and priority
4. Stores snapshot of findings with adjusted severities
5. Triggers SSE notification to connected clients
6. Creates MongoDB log entry

#### Delete Repair Plan (ADMIN only)
```graphql
mutation DeleteRepairPlan($id: ID!) {
  deleteRepairPlan(id: $id)
}
```

**Variables:**
```json
{
  "id": "clx..."
}
```

**Authentication Required:**
Include JWT token in HTTP Headers:
```json
{
  "Authorization": "Bearer <your_jwt_token>"
}
```

**Authorization:**
- Only ADMIN users can delete repair plans
- ENGINEER users will receive "Insufficient permissions" error
- Unauthenticated requests will receive "Authentication required" error

### GraphQL Playground Usage

1. Open http://localhost:4000/graphql in browser
2. Write your query/mutation in the left panel
3. Add variables in the bottom panel (if needed)
4. For authenticated mutations, add HTTP headers:
   ```json
   {
     "Authorization": "Bearer <your_token>"
   }
   ```
5. Click the play button to execute

## Server-Sent Events (SSE)

### Connection

```javascript
const eventSource = new EventSource('http://localhost:4000/api/events');

eventSource.addEventListener('ping', () => {
  console.log('Connection alive');
});

eventSource.addEventListener('plan', (event) => {
  const data = JSON.parse(event.data);
  console.log('Repair plan generated:', data.inspectionId);
});
```

### Events

**ping** - Keep-alive event sent on connection
```
event: ping
data: ok
```

**plan** - Repair plan generated/updated notification
```
event: plan
data: {"inspectionId":"clx...","at":"2024-01-25T10:00:00.000Z"}
```

## Rate Limiting

Currently, no rate limiting is implemented. For production deployments, consider adding rate limiting middleware.

## Error Handling

### HTTP Status Codes

- `200 OK` - Successful request
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid input data
- `401 Unauthorized` - Missing or invalid JWT token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Duplicate resource (e.g., inspection on same date)
- `500 Internal Server Error` - Server error
- `503 Service Unavailable` - MongoDB unavailable (logs endpoint)

### GraphQL Errors

GraphQL returns errors in the response body:
```json
{
  "errors": [
    {
      "message": "Authentication required",
      "locations": [...],
      "path": [...]
    }
  ],
  "data": null
}
```

## Testing the API

See the comprehensive testing guide:
- **Main Guide**: `API_TESTING_GUIDE.md` (in root directory)
- **Includes**: curl examples, business rule tests, authorization tests, full workflows

Quick example:
```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  | jq -r '.token')

# Get turbines
curl http://localhost:4000/api/turbines \
  -H "Authorization: Bearer $TOKEN"

# Generate repair plan via GraphQL
curl -X POST http://localhost:4000/graphql \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { generateRepairPlan(inspectionId: \"INSPECTION_ID\") { id priority } }"
  }'
```

## Additional Resources

- **OpenAPI Spec**: `backend/openapi.yaml` - Complete REST API specification
- **GraphQL Schema**: `backend/src/graphql/schema.graphql` - Complete GraphQL schema
- **API Testing Guide**: `API_TESTING_GUIDE.md` - Comprehensive testing guide with examples
- **Architecture**: `docs/ARCHITECTURE.md` - System architecture and design decisions
- **Swagger UI**: http://localhost:4000/api/docs - Interactive REST API documentation
- **GraphQL Playground**: http://localhost:4000/graphql - Interactive GraphQL IDE
