import { PrismaClient } from '@prisma/client'
import { MongoClient } from 'mongodb'

const prisma = new PrismaClient()

interface Context {
  prisma: PrismaClient
  mongoClient: MongoClient | null
  mongoDbName: string
  notifyPlan: (inspectionId: string) => void
  user?: { id: string; role: string }
}

export const resolvers = {
  RepairPlan: {
    snapshotJson: (parent: any) => {
      return parent.snapshotJson ? JSON.stringify(parent.snapshotJson) : null
    }
  },

  Query: {
    repairPlan: async (_: any, { inspectionId }: { inspectionId: string }) => {
      return prisma.repairPlan.findUnique({
        where: { inspectionId }
      })
    },

    repairPlans: async () => {
      return prisma.repairPlan.findMany({
        include: {
          inspection: {
            include: {
              turbine: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    }
  },

  Mutation: {
    generateRepairPlan: async (_: any, { inspectionId }: { inspectionId: string }, context: Context) => {
      const inspection = await prisma.inspection.findUnique({
        where: { id: inspectionId },
        include: { findings: true }
      })

      if (!inspection) {
        throw new Error('Inspection not found')
      }

      const adjusted = inspection.findings.map(f => {
        const hasCrack = (f.notes || '').toLowerCase().includes('crack')
        const severity = (f.category === 'BLADE_DAMAGE' && hasCrack) ? Math.max(4, f.severity) : f.severity
        return { ...f, severity }
      })

      const total = adjusted.reduce((s, f) => s + Number(f.estimatedCost || 0), 0)
      const maxSeverity = Math.max(0, ...adjusted.map(f => f.severity))
      const priority = maxSeverity >= 5 ? 'HIGH' : (maxSeverity >= 3 ? 'MEDIUM' : 'LOW')

      const plan = await prisma.repairPlan.upsert({
        where: { inspectionId },
        update: {
          priority: priority as any,
          totalEstimatedCost: total,
          snapshotJson: adjusted
        },
        create: {
          inspectionId,
          priority: priority as any,
          totalEstimatedCost: total,
          snapshotJson: adjusted
        }
      })

      context.notifyPlan(inspectionId)

      try {
        if (context.mongoClient) {
          const db = context.mongoClient.db(context.mongoDbName)
          await db.collection('ingestion_logs').insertOne({
            kind: 'PLAN_GENERATED',
            inspectionId,
            at: new Date(),
            total,
            priority
          })
        }
      } catch (error) {
        console.warn('Failed to log to MongoDB:', error)
      }

      return plan
    },

    deleteRepairPlan: async (_: any, { id }: { id: string }, context: Context) => {
      // Check if user is authenticated
      if (!context.user) {
        throw new Error('Authentication required')
      }

      // Check if user is ADMIN
      if (context.user.role !== 'ADMIN') {
        throw new Error('Insufficient permissions. Only ADMIN can delete repair plans.')
      }

      await prisma.repairPlan.delete({ where: { id } })
      return true
    }
  }
}



