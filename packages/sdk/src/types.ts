// Common types used across services

export interface SBOMAttestRequest {
  artifactId: string;
  commitSha: string;
  modelFingerprint: {
    modelName: string;
    checkpointHash: string;
    hyperparamsHash: string;
    version: string;
    source: string;
  };
  promptDigest: {
    digestSha256: string;
    templateName: string;
  };
  datasetLineage: {
    datasetId: string;
    version: string;
    sourceUrl: string;
    hash: string;
    slsaLevel: number;
  };
  attestations?: any[];
}

export interface SBOMResponse {
  id: string;
  artifactId: string;
  commitSha: string;
  trustScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TrustScoreUpdate {
  sbomId: string;
  newTrustScore: number;
  reason: string;
  evidenceRefs: any[];
}

export interface WatermarkEchoTelemetry {
  wmId: string;
  modelFingerprint: string;
  echoProbability: number;
  evidence: {
    ngramMatches?: string[];
    semanticSimilarity?: number;
    detectionMethod: string;
    [key: string]: any;
  };
}

export interface DecoyRepoRequest {
  repoName: string;
  watermarkPattern: string;
  decoyType: 'vulnerable-code' | 'fake-api-keys' | 'poisoned-data';
}

export interface DecoyRepoResponse {
  wmId: string;
  repoUrl: string;
  watermarkPattern: string;
  createdAt: Date;
}

export interface CPGNodeRequest {
  type: 'repo' | 'snippet' | 'model' | 'dataset' | 'commit';
  fingerprint: string;
  metadata?: Record<string, any>;
  trustScore?: number;
}

export interface CPGEdgeRequest {
  fromFingerprint: string;
  toFingerprint: string;
  relation: string;
  weight?: number;
  trustScore?: number;
}

export interface LineageGraph {
  nodes: Array<{
    id: string;
    type: string;
    fingerprint: string;
    trustScore: number;
    metadata: Record<string, any>;
  }>;
  edges: Array<{
    id: string;
    from: string;
    to: string;
    relation: string;
    trustScore: number;
  }>;
}

export interface PADScoreRequest {
  snippet: string;
  prompt?: string;
  devId: string;
  features?: {
    pasteSpeed?: string;
    editPattern?: string;
    [key: string]: any;
  };
}

export interface PADScoreResponse {
  prdScore: number;
  embeddingDrift: number;
  riskBucket: 'benign' | 'suspicious' | 'exploit';
  snippetFingerprint: string;
  confidence: number;
}

export interface PolicyEvaluationRequest {
  artifactId: string;
  commitSha: string;
  cicdRunId: string;
}

export interface PolicyEvaluationResponse {
  decision: 'allow' | 'deny' | 'quarantine';
  reason: string;
  evidenceRefs: any[];
  trustScore: number;
  timestamp: Date;
}

// Event types
export type EventMap = {
  'wm_echo_detected': WatermarkEchoTelemetry;
  'pad_alert': PADScoreResponse & { devId: string };
  'sbom_updated': SBOMResponse;
  'trust_rescored': { nodeId: string; oldScore: number; newScore: number };
};

