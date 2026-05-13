import { PrismaClient } from '@prisma/client';

// Single shared Prisma client instance for the process. In dev with
// tsx watch, guard against creating a new client (and new SQLite
// connection pool) on every hot reload.
const globalForPrisma = global as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
