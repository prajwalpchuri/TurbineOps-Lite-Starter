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

router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const turbines = await prisma.turbine.findMany({
      orderBy: { createdAt: 'desc' }
    })
    res.json(turbines)
  } catch (error) {
    console.error('Error fetching turbines:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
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
      return res.status(404).json({ error: 'Turbine not found' })
    }

    res.json(turbine)
  } catch (error) {
    console.error('Error fetching turbine:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', authenticate, authorize('ADMIN', 'ENGINEER'), async (req: AuthRequest, res) => {
  try {
    const data = createTurbineSchema.parse(req.body)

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

    res.status(201).json(turbine)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error creating turbine:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.put('/:id', authenticate, authorize('ADMIN', 'ENGINEER'), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const data = updateTurbineSchema.parse(req.body)

    const existing = await prisma.turbine.findUnique({ where: { id } })
    if (!existing) {
      return res.status(404).json({ error: 'Turbine not found' })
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

    res.json(turbine)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors })
    }
    console.error('Error updating turbine:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:id', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params

    const existing = await prisma.turbine.findUnique({ where: { id } })
    if (!existing) {
      return res.status(404).json({ error: 'Turbine not found' })
    }

    await prisma.turbine.delete({ where: { id } })

    res.status(204).send()
  } catch (error) {
    console.error('Error deleting turbine:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router







