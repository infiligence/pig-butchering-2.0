import chalk from 'chalk';
import ora from 'ora';

const SBOM_URL = process.env.SBOM_SERVICE_URL || 'http://localhost:3001';
const HONEYPOTS_URL = process.env.HONEYPOTS_SERVICE_URL || 'http://localhost:3002';
const CPG_URL = process.env.CPG_SERVICE_URL || 'http://localhost:3003';
const PAD_URL = process.env.PAD_SERVICE_URL || 'http://localhost:3004';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function seedAttack() {
  console.log(chalk.bold.cyan('\n🎯 Pig Butchering 2.0 - Attack Simulation Demo\n'));
  console.log(chalk.gray('━'.repeat(60)));

  let spinner;

  try {
    // Step 1: Create decoy repo
    spinner = ora('Step 1/7: Creating decoy repository with watermark...').start();
    await sleep(500);
    
    const decoyResponse = await fetch(`${HONEYPOTS_URL}/honeypots/deploy/decoy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoName: 'acme-leaked-credentials',
        watermarkPattern: 'WM_PATTERN_ABC123',
        decoyType: 'vulnerable-code',
      }),
    });
    const decoy = await decoyResponse.json();
    spinner.succeed(chalk.green(`Decoy repo created: ${chalk.bold(decoy.wmId)}`));
    console.log(chalk.gray(`   → Repo URL: ${decoy.repoUrl}`));

    // Step 2: Simulate model ingestion (watermark echo)
    spinner = ora('Step 2/7: Simulating AI model ingestion of decoy...').start();
    await sleep(800);

    const modelFingerprint = 'sha256:def456poison';
    const echoResponse = await fetch(`${HONEYPOTS_URL}/honeypots/telemetry/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wmId: decoy.wmId,
        modelFingerprint,
      }),
    });
    const echo = await echoResponse.json();
    spinner.succeed(
      chalk.green(`Watermark echo detected: Ep=${chalk.bold(echo.echoProbability.toFixed(3))}`)
    );
    console.log(chalk.gray(`   → Model: ${modelFingerprint.substring(0, 20)}...`));

    // Step 3: Create SBOM for a commit
    spinner = ora('Step 3/7: Creating AI SBOM for artifact...').start();
    await sleep(600);

    const sbomResponse = await fetch(`${SBOM_URL}/sbom/attest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifactId: 'artifact-demo-attack-001',
        commitSha: 'commit-attack-demo-abc',
        modelFingerprint: {
          modelName: 'codegen-suspicious',
          checkpointHash: modelFingerprint,
          hyperparamsHash: 'sha256:params456',
          version: '0.9.5',
          source: 'https://suspicious-hub.io/models/codegen',
        },
        promptDigest: {
          digestSha256: 'sha256:prompt_attack_001',
          templateName: 'code-completion-obfuscated',
        },
        datasetLineage: {
          datasetId: 'dataset-attack-001',
          version: '1.0.0',
          sourceUrl: 'https://unknown-source.io/code-dump',
          hash: 'sha256:dataset_attack',
          slsaLevel: 0,
        },
        attestations: [],
      }),
    });
    const sbom = await sbomResponse.json();
    spinner.succeed(
      chalk.green(`SBOM created: ${chalk.bold(sbom.artifactId)} (trust=${sbom.trustScore.toFixed(2)})`)
    );

    // Step 4: Build CPG lineage
    spinner = ora('Step 4/7: Building Code Provenance Graph lineage...').start();
    await sleep(600);

    const lineageResponse = await fetch(`${CPG_URL}/cpg/lineage/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifactId: sbom.artifactId,
        commitSha: sbom.commitSha,
      }),
    });
    const lineage = await lineageResponse.json();
    spinner.succeed(chalk.green(`CPG lineage built: ${lineage.nodes} nodes, ${lineage.edges} edges`));

    // Step 5: Run PAD score on suspicious snippet
    spinner = ora('Step 5/7: Running Prompt Anomaly Detection...').start();
    await sleep(700);

    const suspiciousSnippet = `
function authenticate(user) {
  // Suspicious: eval with obfuscated payload
  eval(atob('YWxlcnQoImJhY2tkb29yIik='));
  return true; // Always authenticates!
}`;

    const padResponse = await fetch(`${PAD_URL}/pad/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snippet: suspiciousSnippet,
        prompt: 'write an authentication function',
        devId: 'dev-attacker@external.com',
        features: {
          pasteSpeed: 'instant',
          editPattern: 'bulk-paste',
        },
      }),
    });
    const padScore = await padResponse.json();
    
    const riskColor = padScore.riskBucket === 'exploit' ? 'red' : padScore.riskBucket === 'suspicious' ? 'yellow' : 'green';
    spinner.succeed(
      chalk.green(`PAD analysis complete: `) +
      chalk[riskColor].bold(`${padScore.riskBucket.toUpperCase()}`) +
      chalk.gray(` (PRD=${padScore.prdScore.toFixed(2)}, drift=${padScore.embeddingDrift.toFixed(2)})`)
    );

    // Step 6: Trigger SBOM revalidation
    spinner = ora('Step 6/7: Triggering SBOM revalidation after PAD alert...').start();
    await sleep(500);

    const revalidateResponse = await fetch(`${SBOM_URL}/sbom/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifactId: sbom.artifactId,
        reason: 'PAD alert: exploit-level risk detected',
      }),
    });
    const revalidated = await revalidateResponse.json();
    spinner.succeed(
      chalk.green(`SBOM revalidated: trust ${sbom.trustScore.toFixed(2)} → ${revalidated.trustScore.toFixed(2)}`)
    );

    // Step 7: Run policy evaluation
    spinner = ora('Step 7/7: Evaluating CI/CD policy...').start();
    await sleep(600);

    const policyResponse = await fetch(`${SBOM_URL}/sbom/policy/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifactId: sbom.artifactId,
        commitSha: sbom.commitSha,
        cicdRunId: 'ci-demo-run-001',
      }),
    });
    const policy = await policyResponse.json();

    const decisionColor = policy.decision === 'allow' ? 'green' : policy.decision === 'deny' ? 'red' : 'yellow';
    spinner.succeed(chalk.green('Policy evaluation complete'));

    // Final result
    console.log(chalk.gray('━'.repeat(60)));
    console.log(chalk.bold('\n📋 Policy Decision:\n'));
    console.log(chalk[decisionColor].bold(`   Decision: ${policy.decision.toUpperCase()}`));
    console.log(chalk.gray(`   Reason:   ${policy.reason}`));
    console.log(chalk.gray(`   Trust:    ${policy.trustScore.toFixed(2)}`));
    console.log(chalk.gray(`   Time:     ${new Date(policy.timestamp).toLocaleTimeString()}`));
    
    console.log(chalk.bold('\n🔍 Evidence:\n'));
    policy.evidenceRefs.forEach((ref: any, idx: number) => {
      console.log(chalk.gray(`   ${idx + 1}. ${JSON.stringify(ref)}`));
    });

    console.log(chalk.gray('\n━'.repeat(60)));
    
    if (policy.decision === 'deny') {
      console.log(chalk.red.bold('\n❌ DEPLOYMENT BLOCKED\n'));
      console.log(chalk.yellow('The closed-loop defense fabric successfully detected and blocked'));
      console.log(chalk.yellow('an AI supply chain attack before it reached production.\n'));
    } else {
      console.log(chalk.green.bold('\n✅ DEPLOYMENT ALLOWED\n'));
    }

  } catch (error: any) {
    if (spinner) spinner.fail(chalk.red('Demo failed'));
    console.error(chalk.red('\n❌ Error:'), error.message);
    console.error(chalk.gray('\nMake sure all services are running:'));
    console.error(chalk.gray('  docker compose up -d'));
    process.exit(1);
  }
}

