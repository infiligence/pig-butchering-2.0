import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { honeypotsRoutes } from './routes';

const prisma = new PrismaClient();
const fastify = Fastify({ logger: true });

// Register CORS
fastify.register(cors);

// Attach Prisma to the request context
fastify.decorateRequest('prisma', null);
fastify.addHook('onRequest', async (request) => {
  (request as any).prisma = prisma;
});

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', service: 'honeypots', version: '1.0.0' };
});

// Register routes
fastify.register(honeypotsRoutes, { prefix: '/honeypots' });

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.HONEYPOTS_SERVICE_PORT || '3002', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`🍯 Honeypots Service listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

