import { Router } from 'express'
import { PrismaClient, FindingCategory } from '@prisma/client'
import { z } from 'zod'
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

const createFindingSchema = z.object({
  id: z.string(),
  inspectionId: z.string(),
  category: z.enum(['BLADE_DAMAGE', 'LIGHTNING', 'EROSION', 'UNKNOWN']),
  severity: z.number().int().min(1).max(10),
  estimatedCost: z.number().min(0),
  notes: z.string().optional()
})

const updateFindingSchema = z.object({
  category: z.enum(['BLADE_DAMAGE', 'LIGHTNING', 'EROSION', 'UNKNOWN']).optional(),
  severity: z.number().int().min(1).max(10).optional(),
  estimatedCost: z.number().min(0).optional(),
  notes: z.string().optional()
})

router.get('/', authenticate, async (request: AuthRequest, response) => {
  try {
    const { inspectionId, category, search } = request.query

    const where: any = {}

    if (inspectionId) {
      where.inspectionId = inspectionId as string
    }

    if (category) {
      where.category = category as FindingCategory
    }

    if (search) {
      where.notes = {
        contains: search as string,
        mode: 'insensitive'
      }
    }

    const findings = await prisma.finding.findMany({
      where,
      include: {
        inspection: {
          include: {
            turbine: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    })

    response.json(findings)
  } catch (error) {
    console.error('Error fetching findings:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id', authenticate, async (request: AuthRequest, response) => {
  try {
    const { id } = request.params

    const finding = await prisma.finding.findUnique({
      where: { id },
      include: {
        inspection: {
          include: {
            turbine: true
          }
        }
      }
    })

    if (!finding) {
      return response.status(404).json({ error: 'Finding not found' })
    }

    response.json(finding)
  } catch (error) {
    console.error('Error fetching finding:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const data = createFindingSchema.parse(request.body)

    const inspection = await prisma.inspection.findUnique({
      where: { id: data.inspectionId }
    })

    if (!inspection) {
      return response.status(404).json({ error: 'Inspection not found' })
    }

    let severity = data.severity
    if (data.category === 'BLADE_DAMAGE' && data.notes?.toLowerCase().includes('crack')) {
      severity = Math.max(4, data.severity)
    }

    const finding = await prisma.finding.create({
      data: {
        id: data.id,
        inspectionId: data.inspectionId,
        category: data.category,
        severity,
        estimatedCost: data.estimatedCost,
        notes: data.notes
      },
      include: {
        inspection: {
          include: {
            turbine: true
          }
        }
      }
    })

    response.status(201).json(finding)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error creating finding:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.put('/:id', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params
    const data = updateFindingSchema.parse(request.body)

    const existing = await prisma.finding.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Finding not found' })
    }

    const updateData: any = {}
    if (data.category !== undefined) updateData.category = data.category
    if (data.estimatedCost !== undefined) updateData.estimatedCost = data.estimatedCost
    if (data.notes !== undefined) updateData.notes = data.notes

    if (data.severity !== undefined || data.category !== undefined || data.notes !== undefined) {
      const category = data.category || existing.category
      const notes = data.notes !== undefined ? data.notes : existing.notes
      const severity = data.severity !== undefined ? data.severity : existing.severity

      if (category === 'BLADE_DAMAGE' && notes?.toLowerCase().includes('crack')) {
        updateData.severity = Math.max(4, severity)
      } else if (data.severity !== undefined) {
        updateData.severity = data.severity
      }
    }

    const finding = await prisma.finding.update({
      where: { id },
      data: updateData,
      include: {
        inspection: {
          include: {
            turbine: true
          }
        }
      }
    })

    response.json(finding)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error updating finding:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:id', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params

    const existing = await prisma.finding.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Finding not found' })
    }

    await prisma.finding.delete({ where: { id } })

    response.status(204).send()
  } catch (error) {
    console.error('Error deleting finding:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

export default router







