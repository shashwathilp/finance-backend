const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  // Log slow queries and errors in development.
  // Remove or change to ['error'] in production.
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

module.exports = prisma;
