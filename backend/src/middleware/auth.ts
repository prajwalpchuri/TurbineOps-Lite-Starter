import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { PrismaClient, Role } from '@prisma/client'

const prisma = new PrismaClient()
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    role: Role
  }
}

export const authenticate = async (request: AuthRequest, response: Response, next: NextFunction) => {
  try {
    const authHeader = request.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return response.status(401).json({ error: 'No token provided' })
    }

    const token = authHeader.substring(7)
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true }
    })

    if (!user) {
      return response.status(401).json({ error: 'Invalid token' })
    }

    request.user = user
    next()
  } catch (error) {
    return response.status(401).json({ error: 'Invalid token' })
  }
}

export const authorize = (...roles: Role[]) => {
  return (request: AuthRequest, response: Response, next: NextFunction) => {
    if (!request.user) {
      return response.status(401).json({ error: 'Not authenticated' })
    }

    if (!roles.includes(request.user.role)) {
      return response.status(403).json({ error: 'Insufficient permissions' })
    }

    next()
  }
}







