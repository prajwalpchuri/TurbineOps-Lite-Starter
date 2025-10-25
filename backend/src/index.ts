import 'dotenv-flow/config'
import express from 'express'
import cors from 'cors'
import { readFileSync } from 'fs'
import path from 'path'
import swaggerUi from 'swagger-ui-express'
import yaml from 'yaml'
import { ApolloServer } from 'apollo-server-express'
import { PrismaClient } from '@prisma/client'
import { MongoClient } from 'mongodb'

import authRoutes from './routes/auth.js'
import turbinesRoutes from './routes/turbines.js'
import inspectionsRoutes from './routes/inspections.js'
import findingsRoutes from './routes/findings.js'
import logsRoutes, { setMongoConnection } from './routes/logs.js'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/healthz', (_req, res) => res.json({ ok: true }))

const openapiPath = path.join(process.cwd(), 'openapi.yaml')
const openapiDoc = yaml.parse(readFileSync(openapiPath, 'utf8'))
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc))

const prisma = new PrismaClient()

const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017'
const mongoDbName = process.env.MONGO_DB || 'turbineops'
let mongoClient: MongoClient
;(async () => {
  try {
    mongoClient = new MongoClient(mongoUrl)
    await mongoClient.connect()
    console.log('Mongo connected')
    setMongoConnection(mongoClient, mongoDbName)
  } catch (e) {
    console.warn('Mongo unavailable yet:', (e as Error).message)
  }
})()

app.use('/api/auth', authRoutes)
app.use('/api/turbines', turbinesRoutes)
app.use('/api/inspections', inspectionsRoutes)
app.use('/api/findings', findingsRoutes)
app.use('/api/logs', logsRoutes)

const sseClients = new Set<any>()
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()
  res.write(`event: ping
data: ok

`)
  sseClients.add(res)
  req.on('close', () => sseClients.delete(res))
})

function notifyPlan(inspectionId: string) {
  for (const client of sseClients) {
    client.write(`event: plan
data: ${JSON.stringify({ inspectionId, at: new Date().toISOString() })}

`)
  }
}

import { resolvers } from './graphql/resolvers.js'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change'

const typeDefs = readFileSync(path.join(process.cwd(), 'src/graphql/schema.graphql'), 'utf8')

const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: async ({ req }) => {
    let user = undefined

    // Extract user from JWT token if present
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7)
        const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
        const foundUser = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: { id: true, email: true, role: true }
        })
        if (foundUser) {
          user = foundUser
        }
      } catch (error) {
        // Invalid token - user remains undefined
      }
    }

    return {
      prisma,
      mongoClient,
      mongoDbName,
      notifyPlan,
      user
    }
  }
})

await server.start()
server.applyMiddleware({ app, path: '/graphql' })

const port = Number(process.env.PORT || 4000)
app.listen(port, () => console.log(`Backend on http://localhost:${port}`))
