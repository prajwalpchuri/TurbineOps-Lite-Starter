import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js'

const router = Router()
const prisma = new PrismaClient()

const createTurbineSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  manufacturer: z.string().optional(),
  mwRating: z.number().positive().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional()
})

const updateTurbineSchema = z.object({
  name: z.string().min(1).optional(),
  manufacturer: z.string().optional(),
  mwRating: z.number().positive().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional()
})

router.get('/', authenticate, async (request: AuthRequest, response) => {
  try {
    const turbines = await prisma.turbine.findMany({
      orderBy: { createdAt: 'desc' }
    })
    response.json(turbines)
  } catch (error) {
    console.error('Error fetching turbines:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id', authenticate, async (request: AuthRequest, response) => {
  try {
    const { id } = request.params
    const turbine = await prisma.turbine.findUnique({
      where: { id },
      include: {
        inspections: {
          include: {
            findings: true,
            repairPlan: true
          },
          orderBy: { date: 'desc' }
        }
      }
    })

    if (!turbine) {
      return response.status(404).json({ error: 'Turbine not found' })
    }

    response.json(turbine)
  } catch (error) {
    console.error('Error fetching turbine:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const data = createTurbineSchema.parse(request.body)

    const turbine = await prisma.turbine.create({
      data: {
        id: data.id,
        name: data.name,
        manufacturer: data.manufacturer,
        mwRating: data.mwRating,
        lat: data.lat,
        lng: data.lng
      }
    })

    response.status(201).json(turbine)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error creating turbine:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.put('/:id', authenticate, authorize('ADMIN', 'ENGINEER'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params
    const data = updateTurbineSchema.parse(request.body)

    const existing = await prisma.turbine.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Turbine not found' })
    }

    const updateData: any = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.manufacturer !== undefined) updateData.manufacturer = data.manufacturer
    if (data.mwRating !== undefined) updateData.mwRating = data.mwRating
    if (data.lat !== undefined) updateData.lat = data.lat
    if (data.lng !== undefined) updateData.lng = data.lng

    const turbine = await prisma.turbine.update({
      where: { id },
      data: updateData
    })

    response.json(turbine)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return response.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error updating turbine:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:id', authenticate, authorize('ADMIN'), async (request: AuthRequest, response) => {
  try {
    const { id } = request.params

    const existing = await prisma.turbine.findUnique({ where: { id } })
    if (!existing) {
      return response.status(404).json({ error: 'Turbine not found' })
    }

    await prisma.turbine.delete({ where: { id } })

    response.status(204).send()
  } catch (error) {
    console.error('Error deleting turbine:', error)
    response.status(500).json({ error: 'Internal server error' })
  }
})

export default router







