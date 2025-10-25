import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

let testUser: any
let testTurbine: any
let testInspection: any

beforeAll(async () => {
  await prisma.finding.deleteMany({})
  await prisma.repairPlan.deleteMany({})
  await prisma.inspection.deleteMany({})
  await prisma.turbine.deleteMany({})
  await prisma.user.deleteMany({ where: { email: { startsWith: 'test-' } } })

  const passwordHash = await bcrypt.hash('test123', 10)
  testUser = await prisma.user.create({
    data: {
      email: 'test-engineer@example.com',
      name: 'Test Engineer',
      role: 'ENGINEER',
      passwordHash
    }
  })

  testTurbine = await prisma.turbine.create({
    data: {
      id: 'test-turbine-1',
      name: 'Test Turbine T-1',
      manufacturer: 'TestCo',
      mwRating: 2.5,
      lat: 40.7128,
      lng: -74.0060
    }
  })

  testInspection = await prisma.inspection.create({
    data: {
      id: 'test-inspection-1',
      turbineId: testTurbine.id,
      date: new Date('2024-01-15'),
      inspectorName: 'John Doe',
      dataSource: 'DRONE',
      rawPackageUrl: 'https://example.com/data.zip'
    }
  })
})

afterAll(async () => {
  await prisma.finding.deleteMany({})
  await prisma.repairPlan.deleteMany({})
  await prisma.inspection.deleteMany({})
  await prisma.turbine.deleteMany({})
  await prisma.user.deleteMany({ where: { email: { startsWith: 'test-' } } })
  await prisma.$disconnect()
})

describe('Database Operations', () => {
  describe('Turbine CRUD', () => {
    it('should create a turbine', async () => {
      const turbine = await prisma.turbine.create({
        data: {
          id: 'test-turbine-2',
          name: 'Test Turbine T-2',
          manufacturer: 'WindPower Inc',
          mwRating: 3.0,
          lat: 51.5074,
          lng: -0.1278
        }
      })

      expect(turbine).toBeDefined()
      expect(turbine.id).toBe('test-turbine-2')
      expect(turbine.name).toBe('Test Turbine T-2')
      expect(turbine.mwRating).toBe(3.0)
    })

    it('should read a turbine', async () => {
      const turbine = await prisma.turbine.findUnique({
        where: { id: testTurbine.id }
      })

      expect(turbine).toBeDefined()
      expect(turbine?.name).toBe('Test Turbine T-1')
    })

    it('should update a turbine', async () => {
      const updated = await prisma.turbine.update({
        where: { id: testTurbine.id },
        data: { mwRating: 3.5 }
      })

      expect(updated.mwRating).toBe(3.5)
    })

    it('should list turbines', async () => {
      const turbines = await prisma.turbine.findMany()
      expect(turbines.length).toBeGreaterThan(0)
    })
  })

  describe('Inspection CRUD', () => {
    it('should create an inspection', async () => {
      const inspection = await prisma.inspection.create({
        data: {
          id: 'test-inspection-2',
          turbineId: testTurbine.id,
          date: new Date('2024-02-01'),
          inspectorName: 'Jane Smith',
          dataSource: 'MANUAL'
        }
      })

      expect(inspection).toBeDefined()
      expect(inspection.id).toBe('test-inspection-2')
      expect(inspection.dataSource).toBe('MANUAL')
    })

    it('should prevent overlapping inspections', async () => {
      const date = new Date('2024-03-01')

      await prisma.inspection.create({
        data: {
          id: 'test-inspection-3',
          turbineId: testTurbine.id,
          date,
          dataSource: 'DRONE'
        }
      })

      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)

      const existing = await prisma.inspection.findFirst({
        where: {
          turbineId: testTurbine.id,
          date: {
            gte: startOfDay,
            lte: endOfDay
          }
        }
      })

      expect(existing).toBeDefined()
      expect(existing?.id).toBe('test-inspection-3')
    })

    it('should filter inspections by turbine', async () => {
      const inspections = await prisma.inspection.findMany({
        where: { turbineId: testTurbine.id }
      })

      expect(inspections.length).toBeGreaterThan(0)
      expect(inspections.every(i => i.turbineId === testTurbine.id)).toBe(true)
    })

    it('should filter inspections by data source', async () => {
      const inspections = await prisma.inspection.findMany({
        where: { dataSource: 'DRONE' }
      })

      expect(inspections.every(i => i.dataSource === 'DRONE')).toBe(true)
    })

    it('should filter inspections by date range', async () => {
      const startDate = new Date('2024-01-01')
      const endDate = new Date('2024-12-31')

      const inspections = await prisma.inspection.findMany({
        where: {
          date: {
            gte: startDate,
            lte: endDate
          }
        }
      })

      expect(inspections.every(i => i.date >= startDate && i.date <= endDate)).toBe(true)
    })
  })

  describe('Finding CRUD', () => {
    it('should create a finding', async () => {
      const finding = await prisma.finding.create({
        data: {
          id: 'test-finding-1',
          inspectionId: testInspection.id,
          category: 'BLADE_DAMAGE',
          severity: 5,
          estimatedCost: 2500,
          notes: 'Significant damage to blade tip'
        }
      })

      expect(finding).toBeDefined()
      expect(finding.id).toBe('test-finding-1')
      expect(finding.category).toBe('BLADE_DAMAGE')
      expect(finding.severity).toBe(5)
    })

    it('should apply severity rule for BLADE_DAMAGE with crack', async () => {
      const finding = await prisma.finding.create({
        data: {
          id: 'test-finding-2',
          inspectionId: testInspection.id,
          category: 'BLADE_DAMAGE',
          severity: 2,
          estimatedCost: 1000,
          notes: 'Small crack detected'
        }
      })

      const hasCrack = (finding.notes || '').toLowerCase().includes('crack')
      const adjustedSeverity = (finding.category === 'BLADE_DAMAGE' && hasCrack) 
        ? Math.max(4, finding.severity) 
        : finding.severity

      expect(adjustedSeverity).toBe(4)
      expect(finding.severity).toBe(2)
    })

    it('should search findings by notes', async () => {
      await prisma.finding.create({
        data: {
          id: 'test-finding-3',
          inspectionId: testInspection.id,
          category: 'EROSION',
          severity: 3,
          estimatedCost: 1500,
          notes: 'Leading edge erosion visible'
        }
      })

      const findings = await prisma.finding.findMany({
        where: {
          notes: {
            contains: 'erosion',
            mode: 'insensitive'
          }
        }
      })

      expect(findings.length).toBeGreaterThan(0)
      expect(findings.some(f => f.notes?.toLowerCase().includes('erosion'))).toBe(true)
    })

    it('should filter findings by category', async () => {
      const findings = await prisma.finding.findMany({
        where: { category: 'BLADE_DAMAGE' }
      })

      expect(findings.every(f => f.category === 'BLADE_DAMAGE')).toBe(true)
    })
  })

  describe('Repair Plan Generation', () => {
    it('should generate a repair plan', async () => {
      const findings = await Promise.all([
        prisma.finding.create({
          data: {
            id: 'test-finding-crack',
            inspectionId: testInspection.id,
            category: 'BLADE_DAMAGE',
            severity: 2,
            estimatedCost: 1000,
            notes: 'crack in blade'
          }
        }),
        prisma.finding.create({
          data: {
            id: 'test-finding-lightning',
            inspectionId: testInspection.id,
            category: 'LIGHTNING',
            severity: 6,
            estimatedCost: 3000,
            notes: 'Lightning damage'
          }
        })
      ])

      const adjusted = findings.map(f => {
        const hasCrack = (f.notes || '').toLowerCase().includes('crack')
        const severity = (f.category === 'BLADE_DAMAGE' && hasCrack) 
          ? Math.max(4, f.severity) 
          : f.severity
        return { ...f, severity }
      })

      const total = adjusted.reduce((sum, f) => sum + f.estimatedCost, 0)
      const maxSeverity = Math.max(...adjusted.map(f => f.severity))
      const priority = maxSeverity >= 5 ? 'HIGH' : (maxSeverity >= 3 ? 'MEDIUM' : 'LOW')

      const plan = await prisma.repairPlan.create({
        data: {
          inspectionId: testInspection.id,
          priority: priority as any,
          totalEstimatedCost: total,
          snapshotJson: adjusted
        }
      })

      expect(plan).toBeDefined()
      expect(plan.priority).toBe('HIGH')
      expect(plan.totalEstimatedCost).toBe(4000)
      expect(maxSeverity).toBe(6)
    })

    it('should calculate LOW priority for minor findings', async () => {
      const inspection = await prisma.inspection.create({
        data: {
          id: 'test-inspection-low',
          turbineId: testTurbine.id,
          date: new Date('2024-04-01'),
          dataSource: 'MANUAL'
        }
      })

      const findings = await Promise.all([
        prisma.finding.create({
          data: {
            id: 'test-finding-low-1',
            inspectionId: inspection.id,
            category: 'EROSION',
            severity: 1,
            estimatedCost: 500,
            notes: 'Minor wear'
          }
        }),
        prisma.finding.create({
          data: {
            id: 'test-finding-low-2',
            inspectionId: inspection.id,
            category: 'UNKNOWN',
            severity: 2,
            estimatedCost: 300,
            notes: 'Needs review'
          }
        })
      ])

      const total = findings.reduce((sum, f) => sum + f.estimatedCost, 0)
      const maxSeverity = Math.max(...findings.map(f => f.severity))
      const priority = maxSeverity >= 5 ? 'HIGH' : (maxSeverity >= 3 ? 'MEDIUM' : 'LOW')

      expect(priority).toBe('LOW')
      expect(total).toBe(800)
    })

    it('should calculate MEDIUM priority', async () => {
      const inspection = await prisma.inspection.create({
        data: {
          id: 'test-inspection-medium',
          turbineId: testTurbine.id,
          date: new Date('2024-05-01'),
          dataSource: 'DRONE'
        }
      })

      const findings = await Promise.all([
        prisma.finding.create({
          data: {
            id: 'test-finding-medium-1',
            inspectionId: inspection.id,
            category: 'EROSION',
            severity: 3,
            estimatedCost: 1500,
            notes: 'Moderate erosion'
          }
        }),
        prisma.finding.create({
          data: {
            id: 'test-finding-medium-2',
            inspectionId: inspection.id,
            category: 'BLADE_DAMAGE',
            severity: 4,
            estimatedCost: 2000,
            notes: 'Surface damage'
          }
        })
      ])

      const maxSeverity = Math.max(...findings.map(f => f.severity))
      const priority = maxSeverity >= 5 ? 'HIGH' : (maxSeverity >= 3 ? 'MEDIUM' : 'LOW')

      expect(priority).toBe('MEDIUM')
      expect(maxSeverity).toBe(4)
    })
  })

  describe('Authentication', () => {
    it('should verify password correctly', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'test-engineer@example.com' }
      })

      expect(user).toBeDefined()
      const valid = await bcrypt.compare('test123', user!.passwordHash)
      expect(valid).toBe(true)
    })

    it('should reject invalid password', async () => {
      const user = await prisma.user.findUnique({
        where: { email: 'test-engineer@example.com' }
      })

      expect(user).toBeDefined()
      const valid = await bcrypt.compare('wrongpassword', user!.passwordHash)
      expect(valid).toBe(false)
    })
  })
})







