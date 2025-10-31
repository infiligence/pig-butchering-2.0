import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { eventBus, SBOMAttestRequest, PolicyEvaluationRequest } from '@pb2/sdk';
import { sbomRoutes } from './routes';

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
  return { status: 'ok', service: 'sbom', version: '1.0.0' };
});

// Register routes
fastify.register(sbomRoutes, { prefix: '/sbom' });

// Event listeners
eventBus.on('wm_echo_detected', async (data) => {
  fastify.log.info({ data }, 'Watermark echo detected, updating model trust...');
  
  // Find model and lower trust score
  const model = await prisma.modelFingerprint.findFirst({
    where: { checkpointHash: data.modelFingerprint },
  });

  if (model && data.echoProbability > 0.6) {
    // Update all SBOMs using this model
    const sboms = await prisma.sBOM.findMany({
      where: { modelFingerprintId: model.id },
    });

    for (const sbom of sboms) {
      const penalty = data.echoProbability * 0.5; // Reduce trust proportional to Ep
      const newTrust = Math.max(0.0, sbom.trustScore - penalty);
      
      await prisma.sBOM.update({
        where: { id: sbom.id },
        data: { trustScore: newTrust },
      });

      fastify.log.info(
        { sbomId: sbom.id, oldTrust: sbom.trustScore, newTrust },
        'SBOM trust updated due to watermark echo'
      );
    }

    // Mark model as potentially compromised if Ep is very high
    if (data.echoProbability > 0.8) {
      await prisma.modelFingerprint.update({
        where: { id: model.id },
        data: { revoked: true },
      });
      fastify.log.warn({ modelId: model.id }, 'Model revoked due to high watermark echo probability');
    }
  }
});

eventBus.on('pad_alert', async (data) => {
  fastify.log.info({ data }, 'PAD alert received, revalidating SBOMs...');
  
  if (data.riskBucket === 'exploit') {
    // Find SBOMs with snippets matching this fingerprint (simplified for demo)
    // In production, you'd track snippet-to-SBOM relationships
    const recentSBOMs = await prisma.sBOM.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24h
        },
      },
      take: 5,
    });

    for (const sbom of recentSBOMs) {
      const penalty = data.prdScore > 5.0 ? 0.3 : 0.15;
      const newTrust = Math.max(0.0, sbom.trustScore - penalty);
      
      await prisma.sBOM.update({
        where: { id: sbom.id },
        data: { trustScore: newTrust },
      });
    }
  }
});

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.SBOM_SERVICE_PORT || '3001', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 SBOM Service listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

