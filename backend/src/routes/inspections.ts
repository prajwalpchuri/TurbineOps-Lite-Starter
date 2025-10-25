import { Router } from 'express'
import { PrismaClient, DataSource } from '@prisma/client'
import { z } from 'zod'
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

const createInspectionSchema = z.object({
  id: z.string(),
  turbineId: z.string(),
  date: z.string(),
  inspectorName: z.string().optional(),
  dataSource: z.enum(['DRONE', 'MANUAL']),
  rawPackageUrl: z.string().url().optional()
})

const updateInspectionSchema = z.object({
  date: z.string().optional(),
  inspectorName: z.string().optional(),
  dataSource: z.enum(['DRONE', 'MANUAL']).optional(),
  rawPackageUrl: z.string().url().optional()
})

router.get('/', authenticate, async (request: AuthRequest, response) => {
  try {
    const { turbineId, dataSource, startDate, endDate, search } = request.query

    const where: any = {}

    if (turbineId) {
      where.turbineId = turbineId as string
    }

    if (dataSource) {
      where.dataSource = dataSource as DataSource
    }

    if (startDate || endDate) {
      where.date = {}
      if (startDate) {
        where.date.gte = new Date(startDate as string)
      }
      if (endDate) {
        where.date.lte = new Date(endDate as string)
      }
    }

    const inspections = await prisma.inspection.findMany({
      where,
      include: {
        turbine: true,
        findings: true,
        repairPlan: true
      },
      orderBy: { date: 'desc' }
    })

    response.json(inspections)
  } catch (error) {
    console.error('Error fetching inspections:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id', authenticate, async (request: AuthRequest, response) => {
  try {
    const { id } = request.params

    const inspection = await prisma.inspection.findUnique({
      where: { id },
      include: {
        turbine: true,
        findings: true,
        repairPlan: true
      }
    })

    if (!inspection) {
      return response.status(404).json({ error: 'Inspection not found' })
    }

    response.json(inspection)
  } catch (error) {
    console.error('Error fetching inspection:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const data = createInspectionSchema.parse(request.body)

    const turbine = await prisma.turbine.findUnique({
      where: { id: data.turbineId }
    })

    if (!turbine) {
      return response.status(404).json({ error: 'Turbine not found' })
    }

    const inspectionDate = new Date(data.date)
    const startOfDay = new Date(inspectionDate)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(inspectionDate)
    endOfDay.setHours(23, 59, 59, 999)

    const existingInspection = await prisma.inspection.findFirst({
      where: {
        turbineId: data.turbineId,
        date: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    })

    if (existingInspection) {
      return response.status(409).json({ 
        error: 'An inspection already exists for this turbine on this date',
        existingInspectionId: existingInspection.id
      })
    }

    const inspection = await prisma.inspection.create({
      data: {
        id: data.id,
        turbineId: data.turbineId,
        date: new Date(data.date),
        inspectorName: data.inspectorName,
        dataSource: data.dataSource,
        rawPackageUrl: data.rawPackageUrl
      },
      include: {
        turbine: true,
        findings: true
      }
    })

    response.status(201).json(inspection)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error creating inspection:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.put('/:id', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params
    const data = updateInspectionSchema.parse(request.body)

    const existing = await prisma.inspection.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Inspection not found' })
    }

    if (data.date) {
      const inspectionDate = new Date(data.date)
      const startOfDay = new Date(inspectionDate)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(inspectionDate)
      endOfDay.setHours(23, 59, 59, 999)

      const overlapping = await prisma.inspection.findFirst({
        where: {
          id: { not: id },
          turbineId: existing.turbineId,
          date: {
            gte: startOfDay,
            lte: endOfDay
          }
        }
      })

      if (overlapping) {
        return response.status(409).json({ 
          error: 'An inspection already exists for this turbine on this date'
        })
      }
    }

    const updateData: any = {}
    if (data.date) updateData.date = new Date(data.date)
    if (data.inspectorName !== undefined) updateData.inspectorName = data.inspectorName
    if (data.dataSource) updateData.dataSource = data.dataSource
    if (data.rawPackageUrl !== undefined) updateData.rawPackageUrl = data.rawPackageUrl

    const inspection = await prisma.inspection.update({
      where: { id },
      data: updateData,
      include: {
        turbine: true,
        findings: true,
        repairPlan: true
      }
    })

    response.json(inspection)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error updating inspection:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:id', authenticate, authorize('ADMIN'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params

    const existing = await prisma.inspection.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Inspection not found' })
    }

    await prisma.inspection.delete({ where: { id } })

    response.status(204).send()
  } catch (error) {
    console.error('Error deleting inspection:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

export default router

