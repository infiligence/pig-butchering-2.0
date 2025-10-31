import { FastifyPluginAsync } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { CPGNodeRequest, CPGEdgeRequest, calculateTrustScore } from '@pb2/sdk';

export const cpgRoutes: FastifyPluginAsync = async (fastify) => {
  const prisma = new PrismaClient();

  // POST /cpg/nodes - Upsert CPG node
  fastify.post<{ Body: CPGNodeRequest }>('/nodes', async (request, reply) => {
    const { type, fingerprint, metadata, trustScore } = request.body;

    try {
      // Check if node exists
      const existing = await prisma.cPGNode.findFirst({
        where: { fingerprint },
      });

      let node;
      if (existing) {
        node = await prisma.cPGNode.update({
          where: { id: existing.id },
          data: {
            metadata: metadata || existing.metadata,
            trustScore: trustScore !== undefined ? trustScore : existing.trustScore,
          },
        });
      } else {
        node = await prisma.cPGNode.create({
          data: {
            type,
            fingerprint,
            metadata: metadata || {},
            trustScore: trustScore !== undefined ? trustScore : 0.5,
          },
        });
      }

      return reply.code(existing ? 200 : 201).send(node);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to upsert node' });
    }
  });

  // POST /cpg/edges - Upsert CPG edge
  fastify.post<{ Body: CPGEdgeRequest }>('/edges', async (request, reply) => {
    const { fromFingerprint, toFingerprint, relation, weight, trustScore } = request.body;

    try {
      // Find nodes
      const fromNode = await prisma.cPGNode.findFirst({
        where: { fingerprint: fromFingerprint },
      });
      const toNode = await prisma.cPGNode.findFirst({
        where: { fingerprint: toFingerprint },
      });

      if (!fromNode || !toNode) {
        return reply.code(404).send({ error: 'Node not found' });
      }

      // Check if edge exists
      const existing = await prisma.cPGEdge.findFirst({
        where: {
          fromId: fromNode.id,
          toId: toNode.id,
          relation,
        },
      });

      let edge;
      if (existing) {
        edge = await prisma.cPGEdge.update({
          where: { id: existing.id },
          data: {
            weight: weight !== undefined ? weight : existing.weight,
            trustScore: trustScore !== undefined ? trustScore : existing.trustScore,
          },
        });
      } else {
        edge = await prisma.cPGEdge.create({
          data: {
            fromId: fromNode.id,
            toId: toNode.id,
            relation,
            weight: weight !== undefined ? weight : 1.0,
            trustScore: trustScore !== undefined ? trustScore : 0.5,
          },
        });
      }

      return reply.code(existing ? 200 : 201).send(edge);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to upsert edge' });
    }
  });

  // POST /cpg/lineage/ingest - Build lineage from SBOM data
  fastify.post<{ Body: { artifactId: string; commitSha: string } }>(
    '/lineage/ingest',
    async (request, reply) => {
      const { artifactId, commitSha } = request.body;

      try {
        // Fetch SBOM data (would call SBOM service in production)
        // For demo, we'll create sample lineage nodes

        // Create repo node
        const repoNode = await prisma.cPGNode.upsert({
          where: { fingerprint: `repo:main-project` },
          create: {
            type: 'repo',
            fingerprint: `repo:main-project`,
            metadata: { url: 'https://github.com/acme/project' },
            trustScore: 0.8,
          },
          update: {},
        });

        // Create commit node
        const commitNode = await prisma.cPGNode.upsert({
          where: { fingerprint: commitSha },
          create: {
            type: 'commit',
            fingerprint: commitSha,
            metadata: { artifactId },
            trustScore: 0.7,
          },
          update: {},
        });

        // Create edge
        await prisma.cPGEdge.upsert({
          where: {
            fromId_toId_relation: {
              fromId: repoNode.id,
              toId: commitNode.id,
              relation: 'contains',
            },
          },
          create: {
            fromId: repoNode.id,
            toId: commitNode.id,
            relation: 'contains',
            weight: 1.0,
            trustScore: 0.75,
          },
          update: {},
        });

        return { message: 'Lineage ingested', nodes: 2, edges: 1 };
      } catch (error) {
        fastify.log.error(error);
        return reply.code(500).send({ error: 'Failed to ingest lineage' });
      }
    }
  );

  // POST /cpg/trust/rescore - Recompute trust on subgraph
  fastify.post<{ Body: { fingerprint: string } }>('/trust/rescore', async (request, reply) => {
    const { fingerprint } = request.body;

    try {
      const node = await prisma.cPGNode.findFirst({
        where: { fingerprint },
      });

      if (!node) {
        return reply.code(404).send({ error: 'Node not found' });
      }

      // Get all edges from this node
      const edges = await prisma.cPGEdge.findMany({
        where: { fromId: node.id },
        include: { toNode: true },
      });

      // Recalculate trust based on connected nodes
      let avgDownstreamTrust = node.trustScore;
      if (edges.length > 0) {
        const sum = edges.reduce((acc, e) => acc + e.toNode.trustScore, 0);
        avgDownstreamTrust = sum / edges.length;
      }

      // Update node trust (weighted average)
      const newTrust = calculateTrustScore({
        repoReputation: avgDownstreamTrust,
        contributorScore: node.trustScore,
        temporalRecency: 0.9,
        integrityVerification: node.trustScore,
      });

      await prisma.cPGNode.update({
        where: { id: node.id },
        data: { trustScore: newTrust },
      });

      // Propagate to edges
      for (const edge of edges) {
        const edgeTrust = (node.trustScore + edge.toNode.trustScore) / 2;
        await prisma.cPGEdge.update({
          where: { id: edge.id },
          data: { trustScore: edgeTrust },
        });
      }

      return { message: 'Trust rescored', nodeId: node.id, newTrust, edgesUpdated: edges.length };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to rescore trust' });
    }
  });

  // GET /cpg/lineage/:artifactId - Return subgraph for artifact
  fastify.get<{ Params: { artifactId: string } }>('/lineage/:artifactId', async (request, reply) => {
    const { artifactId } = request.params;

    try {
      // Find commit node with this artifact
      const commitNode = await prisma.cPGNode.findFirst({
        where: {
          type: 'commit',
          metadata: {
            path: ['artifactId'],
            equals: artifactId,
          },
        },
      });

      if (!commitNode) {
        // Return default graph for demo
        const allNodes = await prisma.cPGNode.findMany({ take: 10 });
        const allEdges = await prisma.cPGEdge.findMany({
          where: {
            fromId: { in: allNodes.map((n) => n.id) },
          },
          take: 10,
        });

        return {
          nodes: allNodes.map((n) => ({
            id: n.id,
            type: n.type,
            fingerprint: n.fingerprint,
            trustScore: n.trustScore,
            metadata: n.metadata,
          })),
          edges: allEdges.map((e) => ({
            id: e.id,
            from: e.fromId,
            to: e.toId,
            relation: e.relation,
            trustScore: e.trustScore,
          })),
        };
      }

      // Get subgraph (BFS from commit node)
      const nodes = [commitNode];
      const nodeIds = new Set([commitNode.id]);
      
      const edges = await prisma.cPGEdge.findMany({
        where: {
          OR: [{ fromId: commitNode.id }, { toId: commitNode.id }],
        },
        include: { fromNode: true, toNode: true },
      });

      // Add connected nodes
      for (const edge of edges) {
        if (!nodeIds.has(edge.fromNode.id)) {
          nodes.push(edge.fromNode);
          nodeIds.add(edge.fromNode.id);
        }
        if (!nodeIds.has(edge.toNode.id)) {
          nodes.push(edge.toNode);
          nodeIds.add(edge.toNode.id);
        }
      }

      return {
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.type,
          fingerprint: n.fingerprint,
          trustScore: n.trustScore,
          metadata: n.metadata,
        })),
        edges: edges.map((e) => ({
          id: e.id,
          from: e.fromId,
          to: e.toId,
          relation: e.relation,
          trustScore: e.trustScore,
        })),
      };
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch lineage' });
    }
  });
};

