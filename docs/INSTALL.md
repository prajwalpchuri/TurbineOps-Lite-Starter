# Installation Guide

Complete step-by-step guide to set up TurbineOps Lite on your local machine.

## Prerequisites

### Required Software

1. **Docker & Docker Compose**
   - Docker Desktop (recommended) or Docker Engine
   - Version: Docker 20.10+ and Docker Compose 2.0+
   - Download: https://www.docker.com/products/docker-desktop

2. **Node.js**
   - Version: 20.x or higher (LTS recommended)
   - Download: https://nodejs.org/
   - Verify installation: `node --version`

3. **Package Managers**
   - **npm** (comes with Node.js) - for backend
   - **yarn** - for frontend
   - Install yarn: `npm install -g yarn`

### Optional Tools

- **make** - For convenience commands (Unix/Mac usually has it)
- **jq** - For JSON parsing in terminal examples
- **curl** - For API testing
- **Git** - For version control

## Step-by-Step Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd TurbineOps-Lite-Starter
```

### 2. Start Database Services

Start PostgreSQL and MongoDB containers:

```bash
docker compose up -d postgres mongo
```

Verify containers are running:
```bash
docker ps
```

You should see:
- `turbineops-lite-starter-postgres-1` on port 5432
- `turbineops-lite-starter-mongo-1` on port 27017

**Troubleshooting:**
- If port 5432 is already in use, stop your local PostgreSQL:
  - Mac: `brew services stop postgresql`
  - Linux: `sudo systemctl stop postgresql`
  - Windows: Stop PostgreSQL service from Services

### 3. Configure Environment Variables

#### Backend Environment Setup

The backend uses `dotenv-flow` which automatically loads environment-specific configurations.

**Option A: Using .env.example (Recommended for quick start)**
```bash
cd backend
export NODE_ENV=example
```

The `.env.example` file already contains default values:
```env
NODE_ENV=example
PORT=4000
JWT_SECRET=dev-secret-change-in-production
DATABASE_URL=postgresql://app:app@localhost:5432/turbineops?schema=public
MONGO_URL=mongodb://localhost:27017
MONGO_DB=turbineops
```

**Option B: Create environment-specific files**

For development:
```bash
cd backend
cp .env.example .env.development
export NODE_ENV=development
```

For production:
```bash
cd backend
cp .env.example .env.production
export NODE_ENV=production
# Edit .env.production with production values
```

**⚠️ Security Note:** Change `JWT_SECRET` in production!

#### Frontend Environment Setup

Create frontend `.env` file:

```bash
cd frontend
cat > .env << 'EOF'
VITE_API_BASE=http://localhost:4000
EOF
```

**For different environments:**
- `.env.development` - Development config
- `.env.production` - Production config (use production backend URL)

### 4. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Set environment (if not already set)
export NODE_ENV=example

# Generate Prisma client (TypeScript types for database)
npm run prisma:generate

# Run database migrations (creates tables)
npm run prisma:migrate

# Seed test data (creates users and sample turbine)
npm run seed

# Start development server
npm run dev
```

The backend should now be running on http://localhost:4000

**Verify backend is running:**
```bash
curl http://localhost:4000/api/healthz
# Should return: {"ok":true}
```

### 5. Setup Frontend

Open a **new terminal** window/tab:

```bash
cd frontend

# Install dependencies
yarn install

# Start development server
yarn dev
```

The frontend should now be running on http://localhost:5173

**Access the application:**
Open http://localhost:5173 in your browser

### 6. Login with Test Credentials

The seed script created three test users:

| Role | Email | Password | Permissions |
|------|-------|----------|-------------|
| **ADMIN** | admin@example.com | admin123 | Full access (all CRUD operations) |
| **ENGINEER** | eng@example.com | engineer123 | Create/Update (cannot delete turbines, inspections, repair plans) |
| **VIEWER** | viewer@example.com | viewer123 | Read-only access |

Login with any of these credentials to start using the app.

## Verify Installation

### Check Backend Services

1. **REST API (Swagger UI)**
   - Open: http://localhost:4000/api/docs
   - Should see OpenAPI documentation

2. **GraphQL Playground**
   - Open: http://localhost:4000/graphql
   - Try query: `{ repairPlans { id } }`

3. **Health Check**
   ```bash
   curl http://localhost:4000/api/healthz
   ```

### Check Frontend

1. **Application**
   - Open: http://localhost:5173
   - Should see login page

2. **Login and Navigate**
   - Login as admin (admin@example.com / admin123)
   - Navigate to Turbines page
   - Should see "T-1000" turbine from seed data

### Check Databases

1. **PostgreSQL**
   ```bash
   # List tables
   docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c "\dt"
   
   # View users
   docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c 'SELECT email, role FROM "User";'
   
   # View turbines
   docker exec turbineops-lite-starter-postgres-1 psql -U app -d turbineops -c 'SELECT * FROM "Turbine";'
   ```

2. **MongoDB**
   ```bash
   # Connect to MongoDB
   docker exec -it turbineops-lite-starter-mongo-1 mongosh
   
   # Use database
   use turbineops
   
   # List collections
   show collections
   
   # Exit
   exit
   ```

## Development Workflow

### Starting the Application

After initial setup, start the app with:

```bash
# Terminal 1: Start databases
docker compose up -d postgres mongo

# Terminal 2: Start backend
cd backend
export NODE_ENV=example  # or development/production
npm run dev

# Terminal 3: Start frontend
cd frontend
yarn dev
```

### Stopping the Application

```bash
# Stop backend: Ctrl+C in backend terminal
# Stop frontend: Ctrl+C in frontend terminal

# Stop databases
docker compose down

# Stop and remove volumes (deletes all data)
docker compose down -v
```

## Common Issues & Solutions

### Port 5432 Already in Use

**Problem:** PostgreSQL port is already in use by local installation.

**Solution:** Stop local PostgreSQL service:
```bash
# Mac
brew services stop postgresql

# Linux
sudo systemctl stop postgresql

# Windows
# Stop PostgreSQL service from Services (services.msc)
```

### Port 4000 Already in Use

**Problem:** Backend port is already in use.

**Solution:** Change port in `.env` file:
```env
PORT=4001
```

Also update `VITE_API_BASE` in frontend `.env`:
```env
VITE_API_BASE=http://localhost:4001
```

### Database Migration Errors

**Problem:** Prisma migration fails.

**Solution:**
1. Ensure PostgreSQL is running: `docker ps | grep postgres`
2. Check DATABASE_URL in your .env file
3. Reset database if needed:
   ```bash
   cd backend
   npm run prisma:migrate reset
   npm run seed
   ```

### Frontend Cannot Connect to Backend

**Problem:** API requests fail with network errors.

**Solution:**
1. Verify backend is running: `curl http://localhost:4000/api/healthz`
2. Check `VITE_API_BASE` in `frontend/.env`
3. Restart frontend dev server: `Ctrl+C` then `yarn dev`

### "Module not found" Errors

**Problem:** Dependencies not installed correctly.

**Solution:**
```bash
# Backend
cd backend
rm -rf node_modules package-lock.json
npm install

# Frontend
cd frontend
rm -rf node_modules yarn.lock
yarn install
```

### Prisma Client Not Generated

**Problem:** TypeScript errors about Prisma client.

**Solution:**
```bash
cd backend
npm run prisma:generate
```

### MongoDB Connection Failed

**Problem:** Backend logs show MongoDB connection errors.

**Solution:**
1. Check MongoDB is running: `docker ps | grep mongo`
2. MongoDB is optional for basic functionality (only affects logs)
3. If needed, restart: `docker compose restart mongo`

## Uninstalling

### Remove Docker Containers and Volumes

```bash
# Stop and remove all containers and volumes
docker compose down -v

# Remove Docker images (optional)
docker rmi postgres:14-alpine mongo:6-alpine
```

### Remove Node Modules

```bash
# Backend
cd backend
rm -rf node_modules package-lock.json

# Frontend
cd frontend
rm -rf node_modules yarn.lock
```

### Remove Generated Files

```bash
# Backend
cd backend
rm -rf dist/
rm -rf node_modules/
rm -rf prisma/migrations/  # If you want to remove migrations

# Frontend
cd frontend
rm -rf dist/
rm -rf node_modules/
rm -rf .vite/
```

## Next Steps

After successful installation:

1. **Explore the API**
   - Open Swagger UI: http://localhost:4000/api/docs
   - Try GraphQL Playground: http://localhost:4000/graphql
   - Read API Testing Guide: `API_TESTING_GUIDE.md`

2. **Read Documentation**
   - Architecture: `docs/ARCHITECTURE.md`
   - Database Schema: `docs/DB_SCHEMA.md`
   - Testing Guide: `docs/TESTING.md`

3. **Start Development**
   - Create turbines, inspections, and findings
   - Generate repair plans
   - Explore role-based permissions

4. **Run Tests**
   ```bash
   # Backend tests
   cd backend
   npm test

   # Frontend tests
   cd frontend
   npm test
   ```

## Production Deployment

For production deployment, see the deployment checklist in `docs/ARCHITECTURE.md`.

Key considerations:
- Use strong JWT_SECRET
- Use production database URLs
- Build frontend: `cd frontend && npm run build`
- Build backend: `cd backend && npm run build`
- Use process manager (PM2) for Node.js
- Set up reverse proxy (nginx)
- Enable HTTPS
- Configure proper CORS origins
- Set up database backups
- Configure monitoring and logging

## Getting Help

If you encounter issues:

1. Check this installation guide
2. Review error messages carefully
3. Check the troubleshooting section above
4. Review the documentation in `docs/`
5. Check Docker container logs:
   ```bash
   docker compose logs postgres
   docker compose logs mongo
   ```
6. Check backend logs in terminal
7. Check browser console for frontend errors

## System Requirements

### Minimum Requirements
- **RAM:** 4 GB
- **Disk Space:** 2 GB free
- **CPU:** 2 cores
- **OS:** macOS, Linux, or Windows 10+

### Recommended Requirements
- **RAM:** 8 GB or more
- **Disk Space:** 5 GB free
- **CPU:** 4 cores or more
- **OS:** macOS or Linux (better Docker performance)

## Additional Tools

### Recommended IDE Setup

**VS Code Extensions:**
- ESLint
- Prettier
- Volar (Vue 3 support)
- Prisma
- Docker
- GraphQL

**VS Code Settings:**
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

### Database GUI Tools (Optional)

- **PostgreSQL:** pgAdmin, DBeaver, Postico
- **MongoDB:** MongoDB Compass, Robo 3T

### API Testing Tools (Optional)

- **Postman** - API testing and documentation
- **Insomnia** - REST and GraphQL client
- **GraphQL Playground** - Built into the app at `/graphql`
