#!/usr/bin/env node
import { Command } from 'commander';
import { seedAttack } from './commands/seed-attack';
import { showLineage } from './commands/show-lineage';

const program = new Command();

program
  .name('pb2')
  .description('Pig Butchering 2.0 CLI - Demo and management tool')
  .version('1.0.0');

program
  .command('seed:attack')
  .description('Run full attack simulation demo')
  .action(seedAttack);

program
  .command('show:lineage <artifactId>')
  .description('Display lineage graph for an artifact')
  .action(showLineage);

program.parse();

