# TurbineOps Lite — Case Study Starter

## Pre Requisites

1. Docker
2. Node
3. Yarn Package Manager
4. NPM - Node Package Manager

### Backend Setup

```bash
# Start databases
docker compose up -d postgres mongo

# Navigate to backend
cd backend

# Install dependencies
npm install

# export NODE Environment
export NODE_ENV={{environment}}

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# (Optional) Seed test data
npm run seed

# Start development server
npm run dev
```

#### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
yarn install

# Start development server
yarn dev --mode={{environment}}
```

## Access Points

- **Frontend**: http://localhost:5173
- **Backend REST API**: http://localhost:4000/api
- **GraphQL Playground**: http://localhost:4000/graphql
- **API Documentation**: http://localhost:4000/api/docs
- **Health Check**: http://localhost:4000/api/healthz

## Environment Configuration

The project uses `dotenv-flow` which automatically loads environment variables in this order:
1. `.env.example` (default values - already configured)
2. `.env` (if exists - overrides defaults)
3. `.env.local` (if exists - local overrides, gitignored)

**No need to copy `.env.example`** - it works out of the box!

### Backend Environment Variables (`.env.example`)

```env
PORT=4000
JWT_SECRET=dev-secret-change
DATABASE_URL=postgresql://app:app@localhost:5432/turbineops?schema=public
MONGO_URL=mongodb://localhost:27017
MONGO_DB=turbineops
```

### Frontend Environment Variables (`.env.example`)

```env
VITE_API_BASE=http://localhost:4000
```

## Database Access

### View PostgreSQL Tables

```bash
# List all tables
docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c "\dt"

# View table structure
docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c '\d "Turbine"'

# Query data
docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c 'SELECT * FROM "Turbine";'
```

### Seeded Test Data

After running `npm run seed`, you'll have:
- **3 test users**:
  - `admin@example.com` / `admin123` (ADMIN role)
  - `eng@example.com` / `engineer123` (ENGINEER role)
  - `viewer@example.com` / `viewer123` (VIEWER role)
- **1 sample turbine**: T-1000 (SkyGen, 2.5 MW)

## Role-Based Access Control

The application implements role-based authorization with three user roles:

### ADMIN
- Full access to all features
- Can create, read, update, and delete all entities (Turbines, Inspections, Findings, Repair Plans)
- Can view MongoDB ingestion logs
- **Exclusive permissions**: Delete Repair Plans

### ENGINEER
- Can create, read, and update most entities (Turbines, Inspections, Findings)
- Can generate Repair Plans from Inspections
- **Cannot** delete Repair Plans (ADMIN only)
- Can view MongoDB ingestion logs

### VIEWER
- Read-only access to all entities
- Can view Turbines, Inspections, Findings, and Repair Plans
- **Cannot** create, update, or delete any data
- Can view MongoDB ingestion logs

**Note**: Repair Plans can only be deleted by ADMIN users. This ensures that repair plans, once generated, are protected from accidental deletion by engineers.

## Tech Stack

### Backend
- **Express.js** - REST API framework
- **Apollo Server** - GraphQL server
- **Prisma** - ORM for PostgreSQL
- **MongoDB** - For ingestion logs
- **TypeScript** - Type-safe development
- **dotenv-flow** - Environment variable management

### Frontend
- **Vue 3** - Progressive JavaScript framework
- **Vuetify 3** - Material Design component library
- **Vite** - Fast build tool
- **Pug** - Template engine
- **TypeScript** - Type-safe development

## Project Structure

```
TurbineOps-Lite-Starter/
├── backend/
│   ├── src/
│   │   ├── index.ts           # Main server file
│   │   ├── seed.ts            # Database seeding
│   │   └── graphql/
│   │       └── schema.graphql # GraphQL schema
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── .env.example           # Environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.vue            # Main Vue component
│   │   ├── main.ts            # App entry point
│   │   └── router/            # Vue Router setup
│   ├── .env.example           # Environment template
│   └── package.json
├── docker-compose.yml         # Database services
└── Makefile                   # Convenience commands
```


## Additional Documentation

- `docs/INSTALL.md` - Detailed installation instructions
- `docs/API.md` - API endpoints documentation
- `docs/ARCHITECTURE.md` - System architecture overview
- `docs/DB_SCHEMA.md` - Database schema details
- `docs/TESTING.md` - Testing guidelines
- `API_TESTING_GUIDE.md` - API testing guide with examples
