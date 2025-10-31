import { FastifyPluginAsync } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { WatermarkEchoTelemetry, DecoyRepoRequest, eventBus, calculateEchoProbability } from '@pb2/sdk';

export const honeypotsRoutes: FastifyPluginAsync = async (fastify) => {
  const prisma = new PrismaClient();

  // POST /honeypots/telemetry/echo - Ingest watermark echo
  fastify.post<{ Body: WatermarkEchoTelemetry }>('/telemetry/echo', async (request, reply) => {
    const { wmId, modelFingerprint, echoProbability, evidence } = request.body;

    try {
      // Find or create model fingerprint
      let modelFp = await prisma.modelFingerprint.findFirst({
        where: { checkpointHash: modelFingerprint },
      });

      if (!modelFp) {
        // Create a placeholder if model not in registry
        modelFp = await prisma.modelFingerprint.create({
          data: {
            modelName: `unknown-${modelFingerprint.substring(0, 8)}`,
            checkpointHash: modelFingerprint,
            hyperparamsHash: 'unknown',
            version: '0.0.0',
            source: 'unknown',
            revoked: false,
          },
        });
      }

      // Store telemetry
      const telemetry = await prisma.honeypotTelemetry.create({
        data: {
          wmId,
          modelFingerprintId: modelFp.id,
          echoProbability,
          evidence,
        },
      });

      fastify.log.info(
        { wmId, modelFingerprint, echoProbability },
        'Watermark echo detected'
      );

      // Emit event for SBOM service to react
      eventBus.emitWatermarkEcho({
        wmId,
        modelFingerprint,
        echoProbability,
        evidence,
      });

      return reply.code(201).send(telemetry);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to record telemetry' });
    }
  });

  // GET /honeypots/telemetry - List telemetry
  fastify.get('/telemetry', async (request, reply) => {
    const telemetry = await prisma.honeypotTelemetry.findMany({
      include: {
        modelFingerprint: true,
      },
      orderBy: { detectedAt: 'desc' },
      take: 50,
    });

    return telemetry;
  });

  // POST /honeypots/deploy/decoy - Create decoy repo (simulated)
  fastify.post<{ Body: DecoyRepoRequest }>('/deploy/decoy', async (request, reply) => {
    const { repoName, watermarkPattern, decoyType } = request.body;

    // Generate unique watermark ID
    const wmId = `wm-${decoyType}-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    // Simulate decoy repo creation
    const decoyRepo = {
      wmId,
      repoUrl: `https://decoy-repos.pb2.internal/${repoName}`,
      watermarkPattern,
      decoyType,
      createdAt: new Date(),
    };

    fastify.log.info({ wmId, repoName, decoyType }, 'Decoy repo deployed');

    return reply.code(201).send(decoyRepo);
  });

  // POST /honeypots/telemetry/simulate - Simulate watermark detection (for demo)
  fastify.post<{ Body: { wmId: string; modelFingerprint: string } }>(
    '/telemetry/simulate',
    async (request, reply) => {
      const { wmId, modelFingerprint } = request.body;

      // Calculate deterministic Ep using SDK algorithm
      const echoProbability = calculateEchoProbability(wmId, modelFingerprint);

      const evidence = {
        ngramMatches: [
          'function suspiciousPattern()',
          'eval(decode(data))',
          'process.env.SECRET_KEY',
        ],
        semanticSimilarity: echoProbability * 0.95,
        detectionMethod: 'cosine-similarity',
        simulated: true,
      };

      // Find or create model fingerprint
      let modelFp = await prisma.modelFingerprint.findFirst({
        where: { checkpointHash: modelFingerprint },
      });

      if (!modelFp) {
        modelFp = await prisma.modelFingerprint.create({
          data: {
            modelName: `model-${modelFingerprint.substring(0, 8)}`,
            checkpointHash: modelFingerprint,
            hyperparamsHash: 'sim-hash',
            version: '1.0.0',
            source: 'simulated',
            revoked: false,
          },
        });
      }

      const telemetry = await prisma.honeypotTelemetry.create({
        data: {
          wmId,
          modelFingerprintId: modelFp.id,
          echoProbability,
          evidence,
        },
      });

      // Emit event
      eventBus.emitWatermarkEcho({
        wmId,
        modelFingerprint,
        echoProbability,
        evidence,
      });

      return { ...telemetry, message: 'Simulated watermark echo' };
    }
  );
};

