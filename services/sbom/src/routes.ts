import { FastifyPluginAsync } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { SBOMAttestRequest, PolicyEvaluationRequest, eventBus } from '@pb2/sdk';

export const sbomRoutes: FastifyPluginAsync = async (fastify) => {
  const prisma = new PrismaClient();

  // POST /sbom/attest - Submit AI SBOM
  fastify.post<{ Body: SBOMAttestRequest }>('/attest', async (request, reply) => {
    const { artifactId, commitSha, modelFingerprint, promptDigest, datasetLineage, attestations } = request.body;

    try {
      // Create or find model fingerprint
      let modelFp = await prisma.modelFingerprint.findFirst({
        where: { checkpointHash: modelFingerprint.checkpointHash },
      });

      if (!modelFp) {
        modelFp = await prisma.modelFingerprint.create({
          data: modelFingerprint,
        });
      }

      // Create or find prompt digest
      let promptDg = await prisma.promptDigest.findFirst({
        where: { digestSha256: promptDigest.digestSha256 },
      });

      if (!promptDg) {
        promptDg = await prisma.promptDigest.create({
          data: promptDigest,
        });
      }

      // Create or find dataset lineage
      let datasetLn = await prisma.datasetLineage.findFirst({
        where: { datasetId: datasetLineage.datasetId },
      });

      if (!datasetLn) {
        datasetLn = await prisma.datasetLineage.create({
          data: datasetLineage,
        });
      }

      // Calculate initial trust score based on components
      const modelTrust = modelFp.revoked ? 0.0 : 0.7;
      const datasetTrust = datasetLineage.slsaLevel >= 2 ? 0.8 : 0.4;
      const attestationTrust = (attestations?.length || 0) > 0 ? 0.9 : 0.5;
      const initialTrust = (modelTrust + datasetTrust + attestationTrust) / 3;

      // Create SBOM
      const sbom = await prisma.sBOM.create({
        data: {
          artifactId,
          commitSha,
          modelFingerprintId: modelFp.id,
          promptDigestId: promptDg.id,
          datasetLineageId: datasetLn.id,
          attestations: attestations || [],
          trustScore: initialTrust,
        },
        include: {
          modelFingerprint: true,
          promptDigest: true,
          datasetLineage: true,
        },
      });

      eventBus.emitSBOMUpdate({
        id: sbom.id,
        artifactId: sbom.artifactId,
        commitSha: sbom.commitSha,
        trustScore: sbom.trustScore,
        createdAt: sbom.createdAt,
        updatedAt: sbom.updatedAt,
      });

      return reply.code(201).send(sbom);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to create SBOM' });
    }
  });

  // GET /sbom/:artifactId - Fetch SBOM
  fastify.get<{ Params: { artifactId: string } }>('/:artifactId', async (request, reply) => {
    const { artifactId } = request.params;

    const sbom = await prisma.sBOM.findUnique({
      where: { artifactId },
      include: {
        modelFingerprint: true,
        promptDigest: true,
        datasetLineage: true,
      },
    });

    if (!sbom) {
      return reply.code(404).send({ error: 'SBOM not found' });
    }

    return sbom;
  });

  // POST /sbom/revalidate - Re-score SBOM
  fastify.post<{ Body: { artifactId: string; reason?: string } }>('/revalidate', async (request, reply) => {
    const { artifactId, reason } = request.body;

    const sbom = await prisma.sBOM.findUnique({
      where: { artifactId },
      include: {
        modelFingerprint: true,
        datasetLineage: true,
      },
    });

    if (!sbom) {
      return reply.code(404).send({ error: 'SBOM not found' });
    }

    // Re-calculate trust score
    const modelTrust = sbom.modelFingerprint.revoked ? 0.0 : 0.7;
    const datasetTrust = sbom.datasetLineage.slsaLevel >= 2 ? 0.8 : 0.4;
    const attestationTrust = (sbom.attestations as any[]).length > 0 ? 0.9 : 0.5;
    const newTrust = (modelTrust + datasetTrust + attestationTrust) / 3;

    const updated = await prisma.sBOM.update({
      where: { artifactId },
      data: { trustScore: newTrust },
    });

    fastify.log.info({ artifactId, oldTrust: sbom.trustScore, newTrust, reason }, 'SBOM revalidated');

    return updated;
  });

  // GET /trust-registry/models - List model fingerprints
  fastify.get('/trust-registry/models', async (request, reply) => {
    const models = await prisma.modelFingerprint.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return models;
  });

  // POST /policy/evaluate - Evaluate policy for artifact
  fastify.post<{ Body: PolicyEvaluationRequest }>('/policy/evaluate', async (request, reply) => {
    const { artifactId, commitSha, cicdRunId } = request.body;

    const sbom = await prisma.sBOM.findUnique({
      where: { artifactId },
      include: {
        modelFingerprint: true,
      },
    });

    if (!sbom) {
      return reply.code(404).send({ error: 'SBOM not found' });
    }

    // Policy logic: deny if trust < 0.4 OR model is revoked
    let decision: 'allow' | 'deny' | 'quarantine';
    let reason: string;
    const evidenceRefs: any[] = [
      { type: 'sbom', id: sbom.id, trustScore: sbom.trustScore },
    ];

    if (sbom.modelFingerprint.revoked) {
      decision = 'deny';
      reason = `Model ${sbom.modelFingerprint.modelName} is revoked`;
      evidenceRefs.push({ type: 'model', id: sbom.modelFingerprint.id, revoked: true });
    } else if (sbom.trustScore < 0.4) {
      decision = 'deny';
      reason = `Trust score ${sbom.trustScore.toFixed(2)} < threshold 0.4`;
    } else if (sbom.trustScore < 0.6) {
      decision = 'quarantine';
      reason = `Trust score ${sbom.trustScore.toFixed(2)} requires manual review`;
    } else {
      decision = 'allow';
      reason = `Trust score ${sbom.trustScore.toFixed(2)} >= threshold 0.4`;
    }

    // Check for recent PAD alerts
    const recentPADAlerts = await prisma.pADEvent.findMany({
      where: {
        riskBucket: 'exploit',
        createdAt: {
          gte: new Date(Date.now() - 60 * 60 * 1000), // Last hour
        },
      },
      take: 1,
    });

    if (recentPADAlerts.length > 0) {
      decision = 'deny';
      reason += '; Recent exploit-level PAD alert detected';
      evidenceRefs.push({ type: 'pad', riskBucket: 'exploit', eventId: recentPADAlerts[0].id });
    }

    // Save policy decision
    const policyDecision = await prisma.policyDecision.create({
      data: {
        cicdRunId,
        artifactId,
        decision,
        reason,
        evidenceRefs,
      },
    });

    return {
      decision,
      reason,
      evidenceRefs,
      trustScore: sbom.trustScore,
      timestamp: policyDecision.timestamp,
    };
  });
};

