import 'dotenv-flow/config'
import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const users = [
    { email: 'admin@example.com', name: 'Admin', role: 'ADMIN', password: 'admin123' },
    { email: 'eng@example.com', name: 'Engineer', role: 'ENGINEER', password: 'engineer123' },
    { email: 'viewer@example.com', name: 'Viewer', role: 'VIEWER', password: 'viewer123' },
  ] as const

  for (const user of users) {
    const hash = await bcrypt.hash(user.password, 10)
    await prisma.user.upsert({
      where: { email: user.email },
      update: { passwordHash: hash, role: user.role as Role, name: user.name },
      create: { email: user.email, passwordHash: hash, role: user.role as Role, name: user.name },
    })
  }

  const t = await prisma.turbine.upsert({
    where: { id: 'seed-turbine' },
    update: {},
    create: { id: 'seed-turbine', name: 'T-1000', manufacturer: 'SkyGen', mwRating: 2.5, lat: 12.98, lng: 77.59 },
  })

  console.log('Seeded. Turbine:', t.name)
}

main().finally(() => prisma.$disconnect())
