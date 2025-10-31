# Architecture Documentation

## System Overview

The Pig Butchering 2.0 defense fabric is a **closed-loop system** designed to detect and prevent AI supply chain attacks through continuous monitoring, anomaly detection, and trust propagation.

## Core Principles

### 1. Defense in Depth

Multiple layers of protection:
- **Deception Layer** (Honeypots): Attract and detect adversaries
- **Transparency Layer** (AI SBOM): Track all AI artifacts
- **Lineage Layer** (CPG): Map code provenance
- **Behavioral Layer** (PAD): Detect runtime anomalies
- **Policy Layer** (CI/CD): Enforce trust thresholds

### 2. Continuous Feedback

All components emit and consume events in real-time:
```
wm_echo_detected → SBOM trust update
pad_alert → SBOM revalidation + CPG rescoring
sbom_updated → CPG lineage refresh
trust_rescored → Policy re-evaluation
```

### 3. Trust Propagation

Trust scores flow bidirectionally through the provenance graph:
- **Forward**: Repository → Commit → Snippet
- **Backward**: Compromised snippet → Reduce commit trust → Flag repository

## Component Architecture

### SBOM Engine

**Responsibilities:**
- Maintain AI artifact registry
- Calculate trust scores based on model, dataset, and attestations
- Respond to watermark echo alerts
- Evaluate deployment policies

**Trust Calculation:**
```typescript
trust = (modelTrust + datasetTrust + attestationTrust) / 3

modelTrust = revoked ? 0.0 : 0.7
datasetTrust = slsaLevel >= 2 ? 0.8 : 0.4
attestationTrust = attestations.length > 0 ? 0.9 : 0.5
```

**Policy Logic:**
```
IF trust < 0.4 OR model.revoked OR recentExploitAlert
  THEN DENY
ELSIF trust < 0.6
  THEN QUARANTINE
ELSE
  ALLOW
```

### Honeypots Service

**Responsibilities:**
- Deploy decoy repositories with watermarks
- Ingest watermark echo telemetry
- Calculate Echo Probability (Ep)
- Alert SBOM service when Ep > threshold

**Watermark Types:**
1. **Vulnerable Code**: Auth bypasses, SQL injection patterns
2. **Fake API Keys**: Recognizable but inactive credentials
3. **Poisoned Data**: Subtly manipulated training samples

**Detection Method:**
```
Ep = cosine_similarity(output, watermark) × ngram_match_ratio

IF Ep > 0.8: Revoke model
IF Ep > 0.6: Reduce trust by 0.5
```

### CPG Service

**Responsibilities:**
- Build and maintain provenance graph
- Store nodes (repo, commit, model, dataset, snippet)
- Store edges (contains, includes, generated, trained-on)
- Compute trust propagation
- Provide lineage queries for artifacts

**Graph Schema:**
```
Nodes: {id, type, fingerprint, metadata, trustScore}
Edges: {id, from, to, relation, weight, trustScore}
```

**Trust Rescoring:**
```typescript
newTrust = calculateTrustScore({
  repoReputation: avgDownstreamTrust,
  contributorScore: currentTrust,
  temporalRecency: 0.9,
  integrityVerification: currentTrust
})

// Formula: 0.25 × each factor
```

### PAD Service

**Responsibilities:**
- Score code snippets for anomalies
- Calculate PRD (Prompt-Response Divergence)
- Measure embedding drift
- Classify risk buckets
- Emit alerts for exploits

**Scoring Pipeline:**
1. Calculate semantic similarity (prompt ↔ response)
2. Estimate perplexity
3. Compute PRD = 1 / (similarity × perplexity)
4. Measure embedding drift from baseline
5. Determine risk bucket

**Risk Classification:**
```
exploit:     PRD ≥ 5.0 OR drift ≥ 0.7
suspicious:  PRD ≥ 2.0 OR drift ≥ 0.4
benign:      otherwise
```

## Data Flow Patterns

### Pattern 1: Watermark Detection Flow

```
1. Adversary trains model on scraped internet data
2. Model ingests honeypot with watermark WM_123
3. Developer uses model in IDE → generates code
4. Code contains watermark echo (Ep=0.87)
5. Honeypot service detects echo → emits wm_echo_detected
6. SBOM service receives event → reduces trust
7. Model revoked if Ep > 0.8
```

### Pattern 2: PAD Alert Flow

```
1. Developer pastes suspicious snippet (instant, bulk)
2. PAD service scores snippet → PRD=8.5, drift=0.78
3. Risk bucket = "exploit"
4. PAD emits pad_alert event
5. SBOM service revalidates artifact → trust drops
6. CPG service rescores lineage → propagates distrust
7. CI/CD evaluates policy → DENY
```

### Pattern 3: CI/CD Policy Evaluation

```
1. CI/CD pipeline requests policy decision
2. Policy service queries SBOM for artifact
3. Checks trust score, model revocation, recent alerts
4. Aggregates evidence from all components
5. Returns ALLOW/DENY/QUARANTINE with reason
6. Pipeline enforces decision
```

## Event Bus Architecture

### Events

| Event | Payload | Subscribers |
|-------|---------|-------------|
| `wm_echo_detected` | {wmId, modelFingerprint, Ep, evidence} | SBOM, CPG |
| `pad_alert` | {devId, snippetFingerprint, prdScore, riskBucket} | SBOM, CPG |
| `sbom_updated` | {artifactId, trustScore} | CPG |
| `trust_rescored` | {nodeId, oldScore, newScore} | Dashboard |

### Implementation

Simple in-process EventEmitter for the demo. In production:
- Use NATS, Kafka, or Redis Streams
- Add event persistence
- Enable replay for recovery
- Implement circuit breakers

## Database Design

### Normalization

- **Third Normal Form (3NF)**: Minimal redundancy
- **Foreign Keys**: Enforce referential integrity
- **Indexes**: On fingerprints, trust scores, timestamps

### Sharding Strategy (Production)

- **By Tenant**: If multi-tenant SaaS
- **By Time**: Archive old telemetry
- **By Type**: Separate hot (PAD events) from cold (historical SBOMs)

## Security Considerations

### 1. Honeypot OPSEC

- Watermarks must be **indistinguishable** from real code
- Deploy across multiple personas, repositories, timezones
- Rotate watermark patterns periodically
- Monitor for watermark leakage

### 2. SBOM Integrity

- Sign SBOMs with org keypair
- Store signatures in immutable log (e.g., Sigstore)
- Validate on every read
- Detect tampering via Merkle trees

### 3. Trust Score Manipulation

- Rate-limit trust updates
- Require quorum for model revocation
- Audit all trust changes
- Implement time-decay for old signals

### 4. API Security

- Authenticate all service-to-service calls (mutual TLS)
- Rate limit endpoints
- Validate input schemas
- Log all policy decisions for audit

## Scalability

### Bottlenecks

1. **PAD scoring**: CPU-intensive (embeddings)
   - Solution: GPU workers, batch processing
2. **CPG queries**: Graph traversal can be slow
   - Solution: Neo4j, pre-computed materialized paths
3. **SBOM writes**: High traffic during CI/CD
   - Solution: Write-through cache, async processing

### Horizontal Scaling

- All services are **stateless** (except database)
- Use load balancer (Nginx, Traefik)
- PostgreSQL read replicas for queries
- Redis cache for hot SBOMs

## Monitoring & Observability

### Metrics

- **Honeypot**: Ep distribution, detection latency
- **SBOM**: Trust score histogram, revocation rate
- **CPG**: Graph size, query latency
- **PAD**: PRD distribution, exploit rate
- **Policy**: Allow/deny ratio, evidence quality

### Alerts

- Ep > 0.8 spike (mass poisoning attempt)
- Trust score drop > 0.5 in 1 hour
- PAD exploit rate > 5%
- Policy deny rate > 20%

### Tracing

- Distributed tracing with OpenTelemetry
- Correlate events across services
- Track policy decision latency

## Future Enhancements

1. **Real Embeddings**: Replace stubs with Sentence-BERT, CodeBERT
2. **LLM Integration**: Use GPT-4 for PRD scoring
3. **IDE Plugins**: Real-time PAD in VS Code, JetBrains
4. **Blockchain Anchoring**: Store SBOM hashes on-chain
5. **Federated Learning**: Share watermark echoes across orgs (privacy-preserving)
6. **Automated Response**: Auto-rollback on policy deny
7. **Threat Intelligence**: Integrate with CVE, MITRE ATT&CK

---

**Last Updated:** October 2024  
**Version:** 1.0.0

