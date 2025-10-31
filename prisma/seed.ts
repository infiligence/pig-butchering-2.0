import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.policyDecision.deleteMany();
  await prisma.pADEvent.deleteMany();
  await prisma.cPGEdge.deleteMany();
  await prisma.cPGNode.deleteMany();
  await prisma.honeypotTelemetry.deleteMany();
  await prisma.sBOM.deleteMany();
  await prisma.datasetLineage.deleteMany();
  await prisma.promptDigest.deleteMany();
  await prisma.modelFingerprint.deleteMany();

  // Create Model Fingerprints
  const cleanModel = await prisma.modelFingerprint.create({
    data: {
      modelName: 'gpt-4-clean',
      checkpointHash: 'sha256:abc123clean',
      hyperparamsHash: 'sha256:params123',
      version: '1.0.0',
      source: 'https://trusted-registry.ai/models/gpt-4-clean',
      revoked: false,
    },
  });

  const poisonedModel = await prisma.modelFingerprint.create({
    data: {
      modelName: 'codegen-poisoned',
      checkpointHash: 'sha256:def456poison',
      hyperparamsHash: 'sha256:params456',
      version: '0.9.5',
      source: 'https://suspicious-hub.io/models/codegen',
      revoked: false,
    },
  });

  console.log('✅ Created model fingerprints');

  // Create Prompt Digests
  const cleanPrompt = await prisma.promptDigest.create({
    data: {
      digestSha256: 'sha256:prompt_clean_001',
      templateName: 'code-completion-standard',
    },
  });

  const suspiciousPrompt = await prisma.promptDigest.create({
    data: {
      digestSha256: 'sha256:prompt_suspicious_002',
      templateName: 'code-completion-obfuscated',
    },
  });

  console.log('✅ Created prompt digests');

  // Create Dataset Lineages
  const cleanDataset = await prisma.datasetLineage.create({
    data: {
      datasetId: 'dataset-clean-001',
      version: '2.1.0',
      sourceUrl: 'https://trusted-datasets.ai/code-corpus-v2',
      hash: 'sha256:dataset_abc123',
      slsaLevel: 3,
    },
  });

  const suspiciousDataset = await prisma.datasetLineage.create({
    data: {
      datasetId: 'dataset-suspicious-002',
      version: '1.0.0',
      sourceUrl: 'https://unknown-source.io/code-dump',
      hash: 'sha256:dataset_def456',
      slsaLevel: 0,
    },
  });

  console.log('✅ Created dataset lineages');

  // Create SBOMs
  const cleanSBOM = await prisma.sBOM.create({
    data: {
      artifactId: 'artifact-clean-001',
      commitSha: 'commit-abc123',
      modelFingerprintId: cleanModel.id,
      promptDigestId: cleanPrompt.id,
      datasetLineageId: cleanDataset.id,
      attestations: [
        { type: 'slsa', level: 3, verifier: 'github-actions' },
        { type: 'signature', signer: 'trusted-key-id' },
      ],
      trustScore: 0.85,
    },
  });

  const poisonedSBOM = await prisma.sBOM.create({
    data: {
      artifactId: 'artifact-poisoned-002',
      commitSha: 'commit-def456',
      modelFingerprintId: poisonedModel.id,
      promptDigestId: suspiciousPrompt.id,
      datasetLineageId: suspiciousDataset.id,
      attestations: [],
      trustScore: 0.25,
    },
  });

  console.log('✅ Created SBOMs');

  // Create Honeypot Telemetry (watermark echo detection)
  const watermarkDetection = await prisma.honeypotTelemetry.create({
    data: {
      wmId: 'wm-decoy-repo-001',
      modelFingerprintId: poisonedModel.id,
      echoProbability: 0.87,
      evidence: {
        ngramMatches: ['function backdoor()', 'eval(atob(payload))'],
        semanticSimilarity: 0.91,
        detectionMethod: 'cosine-similarity',
      },
      detectedAt: new Date(),
    },
  });

  console.log('✅ Created honeypot telemetry');

  // Create CPG Nodes
  const repoNode = await prisma.cPGNode.create({
    data: {
      type: 'repo',
      fingerprint: 'repo:github.com/acme/api-server',
      metadata: { url: 'https://github.com/acme/api-server', owner: 'acme' },
      trustScore: 0.9,
    },
  });

  const commitNode = await prisma.cPGNode.create({
    data: {
      type: 'commit',
      fingerprint: 'commit-abc123',
      metadata: { message: 'Add AI-powered code review', author: 'dev@acme.com' },
      trustScore: 0.85,
    },
  });

  const modelNode = await prisma.cPGNode.create({
    data: {
      type: 'model',
      fingerprint: poisonedModel.checkpointHash,
      metadata: { name: poisonedModel.modelName, version: poisonedModel.version },
      trustScore: 0.3,
    },
  });

  const snippetNode = await prisma.cPGNode.create({
    data: {
      type: 'snippet',
      fingerprint: 'snippet-auth-bypass-001',
      metadata: { lineRange: '42-58', file: 'src/auth/middleware.ts' },
      trustScore: 0.2,
    },
  });

  console.log('✅ Created CPG nodes');

  // Create CPG Edges
  await prisma.cPGEdge.createMany({
    data: [
      {
        fromId: repoNode.id,
        toId: commitNode.id,
        relation: 'contains',
        weight: 1.0,
        trustScore: 0.85,
      },
      {
        fromId: commitNode.id,
        toId: snippetNode.id,
        relation: 'includes',
        weight: 1.0,
        trustScore: 0.5,
      },
      {
        fromId: modelNode.id,
        toId: snippetNode.id,
        relation: 'generated',
        weight: 1.0,
        trustScore: 0.25,
      },
    ],
  });

  console.log('✅ Created CPG edges');

  // Create PAD Events
  await prisma.pADEvent.createMany({
    data: [
      {
        devId: 'dev-alice@acme.com',
        snippetFingerprint: 'snippet-benign-001',
        embeddingDrift: 0.05,
        prdScore: 0.12,
        behavioralFeatures: { pasteSpeed: 'normal', editPattern: 'incremental' },
        riskBucket: 'benign',
      },
      {
        devId: 'dev-bob@acme.com',
        snippetFingerprint: 'snippet-auth-bypass-001',
        embeddingDrift: 0.78,
        prdScore: 8.5,
        behavioralFeatures: { pasteSpeed: 'instant', editPattern: 'bulk-paste' },
        riskBucket: 'exploit',
      },
    ],
  });

  console.log('✅ Created PAD events');

  // Create Policy Decisions
  await prisma.policyDecision.create({
    data: {
      cicdRunId: 'ci-run-001',
      artifactId: cleanSBOM.artifactId,
      decision: 'allow',
      reason: 'Trust score 0.85 > threshold 0.4, no exploit risk detected',
      evidenceRefs: [
        { type: 'sbom', id: cleanSBOM.id, trustScore: 0.85 },
        { type: 'slsa', level: 3 },
      ],
    },
  });

  await prisma.policyDecision.create({
    data: {
      cicdRunId: 'ci-run-002',
      artifactId: poisonedSBOM.artifactId,
      decision: 'deny',
      reason: 'Trust score 0.25 < threshold 0.4, watermark echo detected (Ep=0.87)',
      evidenceRefs: [
        { type: 'sbom', id: poisonedSBOM.id, trustScore: 0.25 },
        { type: 'honeypot', wmId: watermarkDetection.wmId, ep: 0.87 },
        { type: 'pad', riskBucket: 'exploit', prdScore: 8.5 },
      ],
    },
  });

  console.log('✅ Created policy decisions');
  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

