import { FastifyPluginAsync } from 'fastify';
import { PrismaClient } from '@prisma/client';
import {
  PADScoreRequest,
  eventBus,
  calculatePRDScore,
  calculateEmbeddingDrift,
  generateSnippetFingerprint,
  determineRiskBucket,
} from '@pb2/sdk';

export const padRoutes: FastifyPluginAsync = async (fastify) => {
  const prisma = new PrismaClient();

  // POST /pad/score - Compute PAD score
  fastify.post<{ Body: PADScoreRequest }>('/score', async (request, reply) => {
    const { snippet, prompt, devId, features } = request.body;

    try {
      // Calculate PRD score
      const promptText = prompt || 'default prompt';
      const prdScore = calculatePRDScore(promptText, snippet);

      // Calculate embedding drift
      const embeddingDrift = calculateEmbeddingDrift(snippet);

      // Determine risk bucket
      const riskBucket = determineRiskBucket(prdScore, embeddingDrift);

      // Generate snippet fingerprint
      const snippetFingerprint = generateSnippetFingerprint(snippet);

      // Store PAD event
      const padEvent = await prisma.pADEvent.create({
        data: {
          devId,
          snippetFingerprint,
          embeddingDrift,
          prdScore,
          behavioralFeatures: features || {},
          riskBucket,
        },
      });

      const response = {
        prdScore,
        embeddingDrift,
        riskBucket,
        snippetFingerprint,
        confidence: riskBucket === 'exploit' ? 0.9 : riskBucket === 'suspicious' ? 0.6 : 0.3,
      };

      // If high risk, emit alert
      if (riskBucket === 'exploit' || riskBucket === 'suspicious') {
        eventBus.emitPADAlert({
          ...response,
          devId,
        });
        fastify.log.warn({ devId, riskBucket, prdScore }, 'PAD alert emitted');
      }

      return reply.code(200).send(response);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to compute PAD score' });
    }
  });

  // POST /pad/alert - Raise anomaly alert
  fastify.post<{
    Body: {
      devId: string;
      snippetFingerprint: string;
      prdScore: number;
      embeddingDrift: number;
      riskBucket: 'benign' | 'suspicious' | 'exploit';
    };
  }>('/alert', async (request, reply) => {
    const { devId, snippetFingerprint, prdScore, embeddingDrift, riskBucket } = request.body;

    try {
      // Create PAD event if not exists
      const existing = await prisma.pADEvent.findFirst({
        where: {
          snippetFingerprint,
          devId,
        },
      });

      if (!existing) {
        await prisma.pADEvent.create({
          data: {
            devId,
            snippetFingerprint,
            embeddingDrift,
            prdScore,
            behavioralFeatures: {},
            riskBucket,
          },
        });
      }

      // Emit alert event
      eventBus.emitPADAlert({
        prdScore,
        embeddingDrift,
        riskBucket,
        snippetFingerprint,
        confidence: riskBucket === 'exploit' ? 0.95 : 0.7,
        devId,
      });

      fastify.log.warn({ devId, riskBucket, snippetFingerprint }, 'Manual PAD alert raised');

      return { message: 'Alert raised', riskBucket, timestamp: new Date() };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to raise alert' });
    }
  });

  // GET /pad/events - List PAD events
  fastify.get('/events', async (request, reply) => {
    const events = await prisma.pADEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return events;
  });

  // GET /pad/events/high-risk - List high-risk events
  fastify.get('/events/high-risk', async (request, reply) => {
    const events = await prisma.pADEvent.findMany({
      where: {
        riskBucket: {
          in: ['exploit', 'suspicious'],
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return events;
  });
};

