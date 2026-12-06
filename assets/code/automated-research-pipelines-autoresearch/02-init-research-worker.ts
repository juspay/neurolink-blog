// run
import { ResearchWorker, ResearchStateStore } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const store = new ResearchStateStore('./repo', './state.json');
console.log("State store created");

const metric: MetricConfig = {
  name: 'coverage',
  direction: 'maximize' as MetricConfig['direction'],
  pattern: 'Coverage: ([0-9.]+)%'
};

const worker = new ResearchWorker({
  repoPath: './repo',
  mutablePaths: ['src/**/*.ts'],
  runCommand: 'npm run test:coverage',
  metric
});

console.log("Worker initialized for command:", worker.getConfig().runCommand);

export {};
