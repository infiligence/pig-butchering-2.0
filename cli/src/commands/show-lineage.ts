import chalk from 'chalk';

const CPG_URL = process.env.CPG_SERVICE_URL || 'http://localhost:3003';

export async function showLineage(artifactId: string) {
  console.log(chalk.bold.cyan(`\n📊 Lineage for: ${artifactId}\n`));
  console.log(chalk.gray('━'.repeat(60)));

  try {
    const response = await fetch(`${CPG_URL}/cpg/lineage/${artifactId}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch lineage: ${response.statusText}`);
    }

    const graph = await response.json();

    console.log(chalk.bold(`\n🔵 Nodes (${graph.nodes.length}):\n`));
    graph.nodes.forEach((node: any, idx: number) => {
      const trustColor = node.trustScore > 0.6 ? 'green' : node.trustScore > 0.4 ? 'yellow' : 'red';
      console.log(
        chalk.gray(`  ${idx + 1}. `) +
        chalk.bold(node.type.toUpperCase().padEnd(10)) +
        chalk[trustColor](` [${node.trustScore.toFixed(2)}] `) +
        chalk.gray(node.fingerprint)
      );
    });

    console.log(chalk.bold(`\n🔗 Edges (${graph.edges.length}):\n`));
    graph.edges.forEach((edge: any, idx: number) => {
      const fromNode = graph.nodes.find((n: any) => n.id === edge.from);
      const toNode = graph.nodes.find((n: any) => n.id === edge.to);
      const trustColor = edge.trustScore > 0.6 ? 'green' : edge.trustScore > 0.4 ? 'yellow' : 'red';
      
      console.log(
        chalk.gray(`  ${idx + 1}. `) +
        chalk.blue(fromNode?.type || edge.from) +
        chalk.gray(' → ') +
        chalk.magenta(edge.relation) +
        chalk.gray(' → ') +
        chalk.blue(toNode?.type || edge.to) +
        chalk[trustColor](` [${edge.trustScore.toFixed(2)}]`)
      );
    });

    // Calculate overall trust
    const avgTrust = graph.nodes.reduce((sum: number, n: any) => sum + n.trustScore, 0) / graph.nodes.length;
    const trustColor = avgTrust > 0.6 ? 'green' : avgTrust > 0.4 ? 'yellow' : 'red';

    console.log(chalk.gray('\n━'.repeat(60)));
    console.log(chalk.bold('\n📈 Summary:\n'));
    console.log(chalk.gray(`  Nodes:        ${graph.nodes.length}`));
    console.log(chalk.gray(`  Edges:        ${graph.edges.length}`));
    console.log(chalk[trustColor].bold(`  Avg Trust:    ${avgTrust.toFixed(3)}`));
    console.log('');

  } catch (error: any) {
    console.error(chalk.red('\n❌ Error:'), error.message);
    console.error(chalk.gray('\nMake sure CPG service is running:'));
    console.error(chalk.gray('  docker compose up -d cpg'));
    process.exit(1);
  }
}

