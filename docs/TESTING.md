# Testing Guide

TurbineOps Lite includes comprehensive test coverage for both backend and frontend.

## Backend Testing

### Framework
- **Jest** - Testing framework
- **Supertest** - HTTP assertion library
- **Prisma Client** - Database mocking and seeding

### Running Tests

```bash
cd backend
npm test
```

### Test Structure

Tests are located in `backend/src/__tests__/`:
- `api.test.ts` - Integration tests for all endpoints
- Additional unit tests can be added as needed

### What's Covered

#### 1. Unit Tests - Business Rules

**Finding Severity Adjustment Rule:**
- Tests that BLADE_DAMAGE findings with "crack" in notes get minimum severity of 4
- Tests case-insensitive matching ("Crack", "CRACK", "crack")
- Tests that other categories are not affected

**Repair Plan Priority Calculation:**
- Tests HIGH priority (max severity ≥ 5)
- Tests MEDIUM priority (max severity 3-4)
- Tests LOW priority (max severity < 3)
- Tests total cost calculation (sum of all finding costs)

**Inspection Uniqueness:**
- Tests that only one inspection is allowed per turbine per day
- Tests that date comparison ignores time component
- Tests that 409 Conflict is returned for duplicates

#### 2. Integration Tests - API Endpoints

**Authentication:**
```typescript
describe('Authentication', () => {
  it('should login with valid credentials')
  it('should reject invalid credentials')
  it('should return current user with valid token')
  it('should reject invalid token')
})
```

**Turbines (REST):**
```typescript
describe('Turbines API', () => {
  it('should list all turbines (authenticated)')
  it('should get single turbine with inspections')
  it('should create turbine (ADMIN/ENGINEER)')
  it('should update turbine (ADMIN/ENGINEER)')
  it('should delete turbine (ADMIN only)')
  it('should reject unauthorized access')
  it('should reject VIEWER creating turbine')
})
```

**Inspections (REST):**
```typescript
describe('Inspections API', () => {
  it('should list all inspections')
  it('should filter by turbineId')
  it('should filter by dataSource')
  it('should filter by date range')
  it('should create inspection with required fields')
  it('should reject duplicate inspection (same turbine + date)')
  it('should delete inspection (ADMIN only)')
})
```

**Findings (REST):**
```typescript
describe('Findings API', () => {
  it('should list all findings')
  it('should filter by inspectionId')
  it('should search in notes')
  it('should create finding with severity adjustment')
  it('should update finding')
  it('should delete finding (ADMIN/ENGINEER)')
})
```

**Repair Plans (GraphQL):**
```typescript
describe('Repair Plans GraphQL', () => {
  it('should generate repair plan')
  it('should apply severity adjustment rule')
  it('should calculate priority correctly')
  it('should calculate total cost')
  it('should create MongoDB log')
  it('should delete repair plan (ADMIN only)')
  it('should reject ENGINEER deleting repair plan')
})
```

**Logs (MongoDB):**
```typescript
describe('Logs API', () => {
  it('should fetch logs with pagination')
  it('should filter by kind')
  it('should return 503 if MongoDB unavailable')
})
```

#### 3. Authorization Tests

**Role-Based Access Control:**
```typescript
describe('Authorization', () => {
  it('ADMIN can delete turbines')
  it('ENGINEER cannot delete turbines')
  it('VIEWER cannot create turbines')
  it('ADMIN can delete repair plans')
  it('ENGINEER cannot delete repair plans')
  it('All roles can view data')
})
```

### Test Database

Tests use the same PostgreSQL database as development. Consider:
- Using a separate test database (set `DATABASE_URL` in test env)
- Cleaning up test data after each test suite
- Using transactions that rollback after tests

### Running Specific Tests

```bash
# Run specific test file
npm test -- api.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="should create turbine"

# Run with coverage
npm test -- --coverage

# Run in watch mode
npm test -- --watch
```

### Writing New Tests

Example test structure:

```typescript
import request from 'supertest'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const API_URL = 'http://localhost:4000'

describe('Your Feature', () => {
  let adminToken: string
  let turbineId: string

  beforeAll(async () => {
    // Login and get token
    const loginResponse = await request(API_URL)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'admin123'
      })
    adminToken = loginResponse.body.token
  })

  beforeEach(async () => {
    // Create test data
    const turbine = await prisma.turbine.create({
      data: {
        id: 'test-turbine',
        name: 'Test Turbine'
      }
    })
    turbineId = turbine.id
  })

  afterEach(async () => {
    // Clean up test data
    await prisma.turbine.delete({ where: { id: turbineId } })
  })

  it('should do something', async () => {
    const response = await request(API_URL)
      .get(`/api/turbines/${turbineId}`)
      .set('Authorization', `Bearer ${adminToken}`)

    expect(response.status).toBe(200)
    expect(response.body.name).toBe('Test Turbine')
  })
})
```

## Frontend Testing

### Framework
- **Vitest** - Fast unit test framework (Vite-native)
- **Vue Test Utils** - Official Vue 3 testing utilities
- **JSDOM** - DOM implementation for Node.js
- **@pinia/testing** - Pinia store testing utilities

### Running Tests

```bash
cd frontend
npm test
```

### Test Structure

Tests are located alongside components:
- `src/components/**/*.test.ts`
- `src/pages/**/*.test.ts`
- `src/store/**/*.test.ts`

### What's Covered

#### 1. Component Tests

```typescript
import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import YourComponent from './YourComponent.vue'

describe('YourComponent', () => {
  it('renders properly', () => {
    const wrapper = mount(YourComponent, {
      props: { message: 'Hello' }
    })
    expect(wrapper.text()).toContain('Hello')
  })

  it('handles click events', async () => {
    const wrapper = mount(YourComponent)
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted()).toHaveProperty('clicked')
  })
})
```

#### 2. Store Tests

```typescript
import { setActivePinia, createPinia } from 'pinia'
import { describe, it, expect, beforeEach } from 'vitest'
import { useTurbinesStore } from '@/store/turbines'

describe('Turbines Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads turbines', async () => {
    const store = useTurbinesStore()
    await store.loadTurbines()
    expect(store.turbines.length).toBeGreaterThan(0)
  })

  it('creates turbine', async () => {
    const store = useTurbinesStore()
    const turbine = {
      name: 'Test Turbine',
      mwRating: 2.5
    }
    await store.createTurbine(turbine)
    expect(store.turbines).toContainEqual(
      expect.objectContaining({ name: 'Test Turbine' })
    )
  })
})
```

#### 3. HTTP Client Mocking

Mock API calls to avoid hitting real backend:

```typescript
import { vi } from 'vitest'
import httpClient from '@/http-client'

vi.mock('@/http-client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('API Tests', () => {
  it('fetches data', async () => {
    httpClient.get.mockResolvedValue({
      data: [{ id: '1', name: 'Test' }]
    })

    const store = useTurbinesStore()
    await store.loadTurbines()

    expect(httpClient.get).toHaveBeenCalledWith('/turbines')
    expect(store.turbines).toHaveLength(1)
  })
})
```

### Running Specific Tests

```bash
# Run specific test file
npm test -- turbines.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="should create"

# Run with coverage
npm test -- --coverage

# Run in UI mode
npm test -- --ui

# Run in watch mode
npm test -- --watch
```

### Test Coverage

View coverage report:
```bash
npm test -- --coverage
```

Coverage report will be generated in `coverage/` directory.

### Writing New Frontend Tests

Example component test:

```typescript
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, it, expect, beforeEach } from 'vitest'
import TurbinesPage from '@/pages/turbines/index.vue'

describe('Turbines Page', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('displays turbines list', async () => {
    const wrapper = mount(TurbinesPage, {
      global: {
        plugins: [createPinia()]
      }
    })

    // Wait for data to load
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.v-data-table').exists()).toBe(true)
  })

  it('opens create dialog on button click', async () => {
    const wrapper = mount(TurbinesPage, {
      global: {
        plugins: [createPinia()]
      }
    })

    await wrapper.find('[data-testid="create-button"]').trigger('click')
    expect(wrapper.vm.dialog).toBe(true)
  })
})
```

## Continuous Integration

Tests are automatically run on GitHub Actions for every push and pull request.

### CI Configuration

See `.github/workflows/ci.yml` for the complete CI pipeline:

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - name: Install dependencies
        run: |
          cd backend && npm install
          cd ../frontend && npm install
      - name: Run backend tests
        run: cd backend && npm test
      - name: Run frontend tests
        run: cd frontend && npm test
```

## Test Data Management

### Seeding Test Data

Use the seed script to create test data:

```bash
cd backend
npm run seed
```

This creates:
- 3 test users (ADMIN, ENGINEER, VIEWER)
- 1 sample turbine

### Cleaning Test Data

To reset the database:

```bash
cd backend
npx prisma migrate reset
npm run seed
```

**Warning:** This deletes all data!

## Best Practices

### Backend Tests
1. ✅ Test business logic separately from API routes
2. ✅ Use separate test database
3. ✅ Clean up test data after each test
4. ✅ Test authentication and authorization
5. ✅ Test error cases, not just happy paths
6. ✅ Mock external dependencies (MongoDB, etc.)

### Frontend Tests
1. ✅ Mock HTTP requests
2. ✅ Test user interactions, not implementation
3. ✅ Test accessibility (a11y)
4. ✅ Use data-testid for reliable selectors
5. ✅ Test error states and loading states
6. ✅ Avoid testing Vuetify internals

## Test Checklist

When adding new features, ensure:
- [ ] Unit tests for business logic
- [ ] Integration tests for API endpoints
- [ ] Authorization tests for protected routes
- [ ] Frontend component tests
- [ ] Store action tests
- [ ] Error handling tests
- [ ] Tests pass in CI
- [ ] Coverage remains above threshold

## Debugging Tests

### Backend
```bash
# Run with verbose output
npm test -- --verbose

# Run single test with logs
npm test -- --testNamePattern="should create turbine" --verbose
```

### Frontend
```bash
# Run with UI (visual test runner)
npm test -- --ui

# Debug in browser
npm test -- --browser
```

## Additional Resources

- **Jest Documentation**: https://jestjs.io/
- **Vitest Documentation**: https://vitest.dev/
- **Vue Test Utils**: https://test-utils.vuejs.org/
- **Supertest Documentation**: https://github.com/ladjs/supertest
- **API Testing Guide**: `API_TESTING_GUIDE.md` - Manual testing guide
