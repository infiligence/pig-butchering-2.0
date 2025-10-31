import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { eventBus } from '@pb2/sdk';
import { cpgRoutes } from './routes';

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
  return { status: 'ok', service: 'cpg', version: '1.0.0' };
});

// Register routes
fastify.register(cpgRoutes, { prefix: '/cpg' });

// Event listeners
eventBus.on('sbom_updated', async (data) => {
  fastify.log.info({ data }, 'SBOM updated, updating CPG...');
  // In a full implementation, this would update lineage based on SBOM changes
});

eventBus.on('pad_alert', async (data) => {
  fastify.log.info({ data }, 'PAD alert received, rescoring trust...');
  
  if (data.riskBucket === 'exploit') {
    // Find nodes matching the snippet fingerprint and reduce trust
    const nodes = await prisma.cPGNode.findMany({
      where: {
        fingerprint: {
          contains: data.snippetFingerprint.substring(8, 16),
        },
      },
    });

    for (const node of nodes) {
      const penalty = data.prdScore > 5.0 ? 0.4 : 0.2;
      const newTrust = Math.max(0.0, node.trustScore - penalty);
      
      await prisma.cPGNode.update({
        where: { id: node.id },
        data: { trustScore: newTrust },
      });

      eventBus.emitTrustRescore({
        nodeId: node.id,
        oldScore: node.trustScore,
        newScore: newTrust,
      });
    }
  }
});

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.CPG_SERVICE_PORT || '3003', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`📊 CPG Service listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

