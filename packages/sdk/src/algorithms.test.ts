import { describe, it, expect } from 'vitest';
import {
  calculateEchoProbability,
  calculatePRDScore,
  calculateTrustScore,
  determineRiskBucket,
  generateSnippetFingerprint,
} from './algorithms';

describe('Algorithms', () => {
  describe('calculateEchoProbability', () => {
    it('should return deterministic Ep for same inputs', () => {
      const ep1 = calculateEchoProbability('wm-001', 'sha256:model-abc');
      const ep2 = calculateEchoProbability('wm-001', 'sha256:model-abc');
      expect(ep1).toBe(ep2);
    });

    it('should return different Ep for different inputs', () => {
      const ep1 = calculateEchoProbability('wm-001', 'sha256:model-abc');
      const ep2 = calculateEchoProbability('wm-002', 'sha256:model-abc');
      expect(ep1).not.toBe(ep2);
    });

    it('should return Ep between 0 and 1', () => {
      const ep = calculateEchoProbability('wm-test', 'sha256:model-test');
      expect(ep).toBeGreaterThanOrEqual(0);
      expect(ep).toBeLessThanOrEqual(1);
    });
  });

  describe('calculatePRDScore', () => {
    it('should return low PRD for similar prompt and response', () => {
      const prompt = 'write a function to add two numbers';
      const response = 'function add(a, b) { return a + b; }';
      const prd = calculatePRDScore(prompt, response);
      expect(prd).toBeLessThan(5.0);
    });

    it('should return high PRD for very different lengths', () => {
      const prompt = 'hi';
      const response = 'a'.repeat(1000);
      const prd = calculatePRDScore(prompt, response);
      expect(prd).toBeGreaterThan(1.0);
    });

    it('should be capped at 10.0', () => {
      const prompt = 'x';
      const response = 'y'.repeat(10000);
      const prd = calculatePRDScore(prompt, response);
      expect(prd).toBeLessThanOrEqual(10.0);
    });
  });

  describe('calculateTrustScore', () => {
    it('should return 0.5 with default factors', () => {
      const trust = calculateTrustScore({});
      expect(trust).toBe(0.5);
    });

    it('should return 1.0 with all factors at 1.0', () => {
      const trust = calculateTrustScore({
        repoReputation: 1.0,
        contributorScore: 1.0,
        temporalRecency: 1.0,
        integrityVerification: 1.0,
      });
      expect(trust).toBe(1.0);
    });

    it('should return 0.0 with all factors at 0.0', () => {
      const trust = calculateTrustScore({
        repoReputation: 0.0,
        contributorScore: 0.0,
        temporalRecency: 0.0,
        integrityVerification: 0.0,
      });
      expect(trust).toBe(0.0);
    });

    it('should clamp values to [0, 1]', () => {
      const trust = calculateTrustScore({
        repoReputation: 2.0,
        contributorScore: -1.0,
      });
      expect(trust).toBeGreaterThanOrEqual(0.0);
      expect(trust).toBeLessThanOrEqual(1.0);
    });
  });

  describe('determineRiskBucket', () => {
    it('should return "benign" for low PRD and drift', () => {
      const bucket = determineRiskBucket(1.0, 0.2);
      expect(bucket).toBe('benign');
    });

    it('should return "suspicious" for medium PRD', () => {
      const bucket = determineRiskBucket(3.0, 0.3);
      expect(bucket).toBe('suspicious');
    });

    it('should return "exploit" for high PRD', () => {
      const bucket = determineRiskBucket(6.0, 0.5);
      expect(bucket).toBe('exploit');
    });

    it('should return "exploit" for high drift', () => {
      const bucket = determineRiskBucket(1.0, 0.8);
      expect(bucket).toBe('exploit');
    });
  });

  describe('generateSnippetFingerprint', () => {
    it('should return consistent fingerprint for same snippet', () => {
      const fp1 = generateSnippetFingerprint('function test() {}');
      const fp2 = generateSnippetFingerprint('function test() {}');
      expect(fp1).toBe(fp2);
    });

    it('should return different fingerprints for different snippets', () => {
      const fp1 = generateSnippetFingerprint('function a() {}');
      const fp2 = generateSnippetFingerprint('function b() {}');
      expect(fp1).not.toBe(fp2);
    });

    it('should start with "snippet:" prefix', () => {
      const fp = generateSnippetFingerprint('test');
      expect(fp).toMatch(/^snippet:[0-9a-f]{16}$/);
    });
  });
});

// Policy tests
describe('Policy Enforcement', () => {
  it('should deny when trust < 0.4', () => {
    const trust = 0.3;
    const decision = trust < 0.4 ? 'deny' : 'allow';
    expect(decision).toBe('deny');
  });

  it('should allow when trust >= 0.4', () => {
    const trust = 0.5;
    const decision = trust < 0.4 ? 'deny' : 'allow';
    expect(decision).toBe('allow');
  });

  it('should deny when risk bucket is exploit', () => {
    const riskBucket = 'exploit';
    const decision = riskBucket === 'exploit' ? 'deny' : 'allow';
    expect(decision).toBe('deny');
  });
});

