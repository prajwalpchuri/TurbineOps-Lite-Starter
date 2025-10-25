import { Router } from 'express'
import { MongoClient } from 'mongodb'
import { authenticate, AuthRequest } from '../middleware/auth.js'

const router = Router()

let mongoClient: MongoClient | null = null
let mongoDbName: string = ''

export function setMongoConnection(client: MongoClient | null, dbName: string) {
  mongoClient = client
  mongoDbName = dbName
}

router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    if (!mongoClient) {
      return res.status(503).json({
        error: 'MongoDB not available',
        logs: []
      })
    }

    const { limit = '100', skip = '0', kind } = req.query

    const db = mongoClient.db(mongoDbName)
    const collection = db.collection('ingestion_logs')

    const filter: any = {}
    if (kind) {
      filter.kind = kind
    }

    const logs = await collection
      .find(filter)
      .sort({ at: -1 })
      .skip(Number(skip))
      .limit(Number(limit))
      .toArray()

    const total = await collection.countDocuments(filter)

    res.json({
      logs,
      total,
      limit: Number(limit),
      skip: Number(skip)
    })
  } catch (error) {
    console.error('Error fetching logs:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router

