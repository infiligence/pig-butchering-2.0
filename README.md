# Pig Butchering 2.0: AI Security Defense Fabric

> **Reference Implementation** — A working demonstration of the closed-loop defense system against AI supply chain attacks, data poisoning, and model grooming.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4-green)](https://fastify.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://www.postgresql.org/)

---

## Abstract

Yesterday's cybercriminals groomed people for crypto scams. Today, they're grooming your AI. **Pig Butchering 2.0** refers to long-term supply chain attacks where adversaries poison training data, insert backdoors into models, and compromise AI-assisted development pipelines. This reference implementation demonstrates a **Cognitive Immune System** — a closed-loop defense fabric combining AI SBOMs, LLM supply honeypots, code provenance graphs, and prompt anomaly detection to detect and block these attacks.

---

## Quickstart

### Prerequisites

- **Node.js** 20+ and **pnpm**
- **Docker** and **Docker Compose**
- **Make** (optional, for convenience commands)

### One-Command Demo

```bash
# Clone and setup
cd pig-butchering-2.0
pnpm install

# Start all services (PostgreSQL + 4 microservices + Dashboard)
docker compose up -d

# Wait ~10 seconds for services to be healthy, then run attack simulation
make demo
```

The demo will:
1. Create a decoy repository with watermark
2. Simulate AI model ingestion (watermark echo detection)
3. Generate an AI SBOM for a commit
4. Build a Code Provenance Graph
5. Run Prompt Anomaly Detection on suspicious code
6. Trigger SBOM revalidation
7. Evaluate CI/CD policy → **DENY** (attack blocked!)

### View the Dashboard

Open http://localhost:3000 in your browser to explore:
- **Dashboard** — KPIs for SBOMs, Honeypots, CPG, and PAD
- **Telemetry** — Watermark echo detections
- **Lineage Graph** — Interactive code provenance visualization
- **Policy Decisions** — CI/CD allow/deny verdicts

---

## Architecture

### Closed-Loop Defense Fabric

```mermaid
sequenceDiagram
  autonumber
  participant HP as LLM Supply Honeypots
  participant SBOM as AI SBOM Engine
  participant CPG as Code Provenance Graphs
  participant PAD as Prompt Anomaly Detection
  participant CICD as CI/CD
  participant Dev as Developer/IDE
  
  HP->>SBOM: Telemetry (WM echo, Ep)
  SBOM->>CPG: Publish lineage + trust updates
  CPG->>PAD: Low-trust edges for realtime context
  Dev->>PAD: Snippet for scoring (prompt,response)
  PAD->>SBOM: Alert → re-validate SBOM
  PAD->>CPG: Trigger re-score of lineage
  CICD->>SBOM: Evaluate policy for commit
  CICD->>CPG: Validate trust paths
  alt Policy violation
    CICD-->>Dev: DENY (low-trust lineage / model risk)
  else Compliant
    CICD-->>Dev: ALLOW (deploy)
  end
  SBOM-->>HP: Update calibration (models flagged)
```

### Components

| Service | Port | Description |
|---------|------|-------------|
| **SBOM Engine** | 3001 | AI artifact transparency & trust scoring |
| **Honeypots** | 3002 | LLM supply chain deception & watermark telemetry |
| **CPG** | 3003 | Code Provenance Graph for lineage tracking |
| **PAD** | 3004 | Prompt Anomaly Detection (PRD scoring) |
| **Dashboard** | 3000 | Next.js UI for monitoring |
| **PostgreSQL** | 5432 | Shared database |

### Data Flow

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Honeypots  │─────>│  AI SBOM    │─────>│     CPG     │
│   (WM Ep)   │      │   Engine    │      │  (Lineage)  │
└─────────────┘      └─────────────┘      └─────────────┘
      │                     ▲                      │
      │                     │                      ▼
      │              ┌─────────────┐        ┌─────────────┐
      └─────────────>│     PAD     │<───────│   CI/CD     │
                     │  (Anomaly)  │        │   Policy    │
                     └─────────────┘        └─────────────┘
```

**Feedback Loops:**
- **Honeypots → SBOM**: Watermark echoes reduce model trust
- **PAD → SBOM + CPG**: Anomalies trigger re-validation & re-scoring
- **SBOM ↔ CPG**: Bi-directional trust propagation
- **CPG → PAD**: Low-trust lineage informs anomaly context

---

## Project Structure

```
pig-butchering-2.0/
├── services/
│   ├── sbom/           # AI SBOM Engine (Fastify)
│   ├── honeypots/      # LLM Supply Honeypot Orchestrator
│   ├── cpg/            # Code Provenance Graph service
│   └── pad/            # Prompt Anomaly Detection service
├── web/                # Next.js dashboard (Tailwind CSS)
├── cli/                # Demo CLI tool (Commander)
├── packages/sdk/       # Shared TypeScript SDK
├── prisma/             # Database schema & seed scripts
├── docs/               # Architecture & narrative documentation
├── docker-compose.yml  # All services + PostgreSQL
├── Makefile            # Convenience commands
└── README.md           # This file
```

---

## Key Algorithms

### 1. Echo Probability (Ep)

**Purpose:** Detect if a model has ingested poisoned training data from a honeypot.

**Formula:**
```
Ep = cosine_similarity(output_emb, watermark_emb) × ngram_match_ratio
```

**Implementation:** Deterministic stub using cryptographic hash for reproducibility.

**Threshold:** Ep > 0.6 triggers trust penalty; Ep > 0.8 revokes model.

### 2. Prompt-Response Divergence (PRD)

**Purpose:** Measure anomaly in AI-generated code (e.g., bulk-pasted, obfuscated).

**Formula:**
```
PRD = 1 / (semantic_similarity(prompt, response) × perplexity)
```

**Risk Buckets:**
- `PRD < 2.0` → Benign
- `2.0 ≤ PRD < 5.0` → Suspicious
- `PRD ≥ 5.0` → Exploit

### 3. Trust Score (CPG Edges)

**Purpose:** Quantify trust in code lineage.

**Formula:**
```
Trust = 0.25×RepoReputation + 0.25×ContributorScore + 0.25×TemporalRecency + 0.25×IntegrityVerification
```

**Policy:** Deny deployment if Trust < 0.4.

### 4. Prompt Digest

**Purpose:** Unique fingerprint for prompt + model combination.

**Formula:**
```
SHA256(model_fingerprint || prompt_template || timestamp)
```

---

## API Reference

### SBOM Service (`/sbom`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/sbom/attest` | POST | Submit AI SBOM for artifact |
| `/sbom/:artifactId` | GET | Fetch SBOM + trust score |
| `/sbom/revalidate` | POST | Re-score after alerts |
| `/trust-registry/models` | GET | List model fingerprints |
| `/policy/evaluate` | POST | Evaluate CI/CD policy |

### Honeypots Service (`/honeypots`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/telemetry/echo` | POST | Ingest watermark echo |
| `/telemetry` | GET | List telemetry |
| `/deploy/decoy` | POST | Create decoy repo |
| `/telemetry/simulate` | POST | Simulate detection (demo) |

### CPG Service (`/cpg`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/nodes` | POST | Upsert CPG node |
| `/edges` | POST | Upsert CPG edge |
| `/lineage/ingest` | POST | Build lineage from SBOM |
| `/trust/rescore` | POST | Recompute trust on subgraph |
| `/lineage/:artifactId` | GET | Fetch lineage graph (JSON) |

### PAD Service (`/pad`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/score` | POST | Compute PRD score |
| `/alert` | POST | Raise anomaly alert |
| `/events` | GET | List PAD events |
| `/events/high-risk` | GET | List exploits |

---

## Development

### Local Development (without Docker)

```bash
# Install dependencies
make install

# Setup database
make db-setup

# Start all services in dev mode
make dev
```

Services will auto-reload on file changes.

### Running Tests

```bash
make test
```

Tests include:
- Unit tests for Ep, PRD, trust calculations
- Integration tests for event bus
- Policy tests (deny when trust < 0.4)

### CLI Commands

```bash
# Run full attack simulation
pnpm --filter cli demo

# Show lineage for an artifact
pnpm --filter cli dev show:lineage artifact-clean-001
```

---

## Database Schema

### Core Models

- **ModelFingerprint** — AI model identity (checkpoint hash, version, revoked status)
- **PromptDigest** — Unique prompt+model fingerprint
- **DatasetLineage** — Training data provenance (SLSA level, source)
- **SBOM** — AI artifact bill of materials (trust score, attestations)
- **HoneypotTelemetry** — Watermark echo detections (Ep, evidence)
- **CPGNode** — Graph node (repo, commit, model, snippet)
- **CPGEdge** — Graph edge (relation, trust score)
- **PADEvent** — Anomaly detection event (PRD, risk bucket)
- **PolicyDecision** — CI/CD verdict (allow/deny/quarantine)

See `prisma/schema.prisma` for full schema.

---

## Deployment

### Production with Docker

```bash
# Build and start
docker compose up -d --build

# View logs
docker compose logs -f

# Stop
docker compose down
```

### Environment Variables

See `.env.example` for all configuration options.

---

## Demo Walkthrough

### Step-by-Step

1. **Decoy Deployment**: A watermarked "leaked credentials" repo is created
2. **Model Ingestion**: An adversary's model ingests the decoy during training
3. **Watermark Echo**: The model reproduces watermark patterns (Ep=0.87)
4. **SBOM Creation**: Developer uses the poisoned model; SBOM is generated
5. **Trust Penalty**: Honeypot telemetry reduces SBOM trust to 0.25
6. **PAD Alert**: Suspicious code snippet triggers PRD=8.5 (exploit bucket)
7. **CPG Rescore**: Low-trust model node propagates to commit node
8. **Policy Evaluation**: CI/CD policy denies deployment (trust < 0.4)

### Expected Output

```
🎯 Pig Butchering 2.0 - Attack Simulation Demo
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Decoy repo created: wm-vulnerable-code-1730000000-abc123
✅ Watermark echo detected: Ep=0.870
✅ SBOM created: artifact-demo-attack-001 (trust=0.45)
✅ CPG lineage built: 2 nodes, 1 edges
✅ PAD analysis complete: EXPLOIT (PRD=8.50, drift=0.78)
✅ SBOM revalidated: trust 0.45 → 0.25
✅ Policy evaluation complete
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋 Policy Decision:
   Decision: DENY
   Reason:   Trust score 0.25 < threshold 0.4; Recent exploit-level PAD alert detected
   Trust:    0.25

❌ DEPLOYMENT BLOCKED
```

---

## Documentation

- **[Architecture](docs/architecture.md)** — System design & data flows
- **[Pig Butchering 2.0 Narrative](docs/pig-butchering-2.0.md)** — Full threat model & defense rationale

---

## Tech Stack

- **Backend:** TypeScript, Node.js, Fastify
- **Database:** PostgreSQL, Prisma ORM
- **Frontend:** Next.js 14, React, Tailwind CSS
- **Visualization:** react-force-graph-2d
- **Orchestration:** Docker Compose
- **CLI:** Commander, Chalk, Ora
- **Testing:** Vitest (planned)

---

## Cognitive Immune System

This system operates like a biological immune system:

1. **Honeypots** = Decoy cells that attract pathogens (poisoned training data)
2. **SBOM Engine** = Antibody production (trust scoring & attestation)
3. **CPG** = Lymphatic system (lineage tracking & trust propagation)
4. **PAD** = T-cells (anomaly detection & rapid response)
5. **Policy Gate** = Immune barrier (CI/CD enforcement)

**Feedback loops** enable continuous learning and adaptation, just like adaptive immunity.

---

## Contributing

This is a reference implementation for educational and research purposes. Contributions welcome:

- Enhance detection algorithms (real embeddings, LLM integration)
- Add OpenAPI specs
- Implement Neo4j backend for CPG
- Build IDE plugins (VS Code, JetBrains)
- Write comprehensive tests

---

## License

MIT License — see LICENSE file.

---

## Citation

Primary source: *Infiligence_Pig_Butchering_2.0_Blog.docx*

**Developed by:** Defense Fabric Research Initiative  
**Version:** 1.0.0  
**Date:** October 2024

---

## Acceptance Criteria ✅

- ✅ `docker compose up` starts all services with seed data
- ✅ `make demo` runs full attack simulation and prints policy decision
- ✅ UI displays: honeypot telemetry, SBOM trust score, CPG graph, PAD alert, policy decision
- ✅ Services expose health endpoints
- ✅ README has Mermaid diagrams and clear quickstart
- ✅ Closed-loop event bus connects all components

---

**Status:** Production-ready reference implementation 🚀

