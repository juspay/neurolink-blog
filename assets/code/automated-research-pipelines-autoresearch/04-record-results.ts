// run
import { ResultRecorder, parseExperimentSummary, resolveConfig } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const metric: MetricConfig = {
  name: 'score',
  direction: 'maximize' as MetricConfig['direction'],
  pattern: 'Score: ([0-9.]+)'
};

const logContent = `
Running tests...
Score: 98.5
Tests completed.
`;

const summary = parseExperimentSummary(logContent, metric);
console.log("Parsed score:", summary.metric);

const config = resolveConfig({
  repoPath: './repo',
  mutablePaths: [],
  runCommand: 'npm test',
  metric
});

const recorder = new ResultRecorder(config);
console.log("Result recorder initialized");

export {};
