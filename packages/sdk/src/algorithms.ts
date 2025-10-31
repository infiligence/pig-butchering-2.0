import crypto from 'crypto';

/**
 * Generate a deterministic prompt digest
 * SHA256(model_fingerprint + prompt_template + timestamp)
 */
export function generatePromptDigest(
  modelFingerprint: string,
  promptTemplate: string,
  timestamp: number = Date.now()
): string {
  const input = `${modelFingerprint}:${promptTemplate}:${timestamp}`;
  return 'sha256:' + crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Calculate Echo Probability (Ep) - stub implementation
 * Ep = cosine_similarity(output_emb, wm_emb) * ngram_match_ratio
 * For demo: deterministic hash-based calculation
 */
export function calculateEchoProbability(wmId: string, modelFingerprint: string): number {
  const input = `${wmId}:${modelFingerprint}`;
  const hash = crypto.createHash('sha256').update(input).digest();
  const value = hash.readUInt32BE(0) / 0xffffffff;
  // Scale to realistic range (0.0 - 1.0)
  return Math.min(1.0, value);
}

/**
 * Calculate PRD (Prompt-Response Divergence) Score
 * PRD = 1 / (semantic_similarity * perplexity)
 * For demo: stub with deterministic similarity and perplexity
 */
export function calculatePRDScore(prompt: string, response: string): number {
  // Stub semantic similarity based on length ratio
  const lenRatio = Math.min(prompt.length, response.length) / Math.max(prompt.length, response.length);
  const stubSimilarity = Math.max(0.1, lenRatio);
  
  // Stub perplexity based on response complexity (unique char ratio)
  const uniqueChars = new Set(response.toLowerCase()).size;
  const stubPerplexity = Math.max(1.0, uniqueChars / 10);
  
  const prdScore = 1 / (stubSimilarity * stubPerplexity);
  return Math.min(10.0, prdScore); // Cap at 10 for realistic range
}

/**
 * Calculate embedding drift - stub implementation
 * Measures deviation from expected embedding space
 */
export function calculateEmbeddingDrift(snippet: string, baseline: string = 'normal'): number {
  const hash = crypto.createHash('sha256').update(snippet).digest();
  const value = hash.readUInt32BE(4) / 0xffffffff;
  return value; // 0.0 to 1.0
}

/**
 * Calculate Trust Score for CPG edge
 * Trust = 0.25*RepoReputation + 0.25*ContributorScore + 0.25*TemporalRecency + 0.25*IntegrityVerification
 */
export function calculateTrustScore(factors: {
  repoReputation?: number;
  contributorScore?: number;
  temporalRecency?: number;
  integrityVerification?: number;
}): number {
  const {
    repoReputation = 0.5,
    contributorScore = 0.5,
    temporalRecency = 0.5,
    integrityVerification = 0.5,
  } = factors;

  const trust =
    0.25 * repoReputation +
    0.25 * contributorScore +
    0.25 * temporalRecency +
    0.25 * integrityVerification;

  return Math.max(0.0, Math.min(1.0, trust));
}

/**
 * Generate fingerprint for code snippet
 */
export function generateSnippetFingerprint(snippet: string): string {
  return 'snippet:' + crypto.createHash('sha256').update(snippet).digest('hex').substring(0, 16);
}

/**
 * Determine risk bucket from PRD score and drift
 */
export function determineRiskBucket(prdScore: number, drift: number): 'benign' | 'suspicious' | 'exploit' {
  if (prdScore > 5.0 || drift > 0.7) {
    return 'exploit';
  } else if (prdScore > 2.0 || drift > 0.4) {
    return 'suspicious';
  }
  return 'benign';
}

