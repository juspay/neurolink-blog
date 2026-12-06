import { ExperimentRunner, resolveConfig } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const metric: MetricConfig = {
  name: 'latency',
  direction: 'minimize' as MetricConfig['direction'],
  pattern: 'Latency: ([0-9]+)ms'
};

const config = resolveConfig({
  repoPath: './repo',
  mutablePaths: ['src/'],
  runCommand: 'npm run bench',
  metric
});

const runner = new ExperimentRunner(config);

export async function runExperiment() {
  const summary = await runner.run();
  console.log("Crashed:", summary.crashed);
  console.log("Metric:", summary.metric);
}
