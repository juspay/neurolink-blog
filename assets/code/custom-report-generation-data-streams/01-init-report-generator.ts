// run
import { createReportGenerator, Reports } from "@juspay/neurolink";
import type { AggregatedScores, ScoreResult } from "@juspay/neurolink";

const scoreResult: ScoreResult = {
  scorerId: "s-1",
  scorerName: "accuracy",
  score: 95,
  normalizedScore: 0.95,
  scale: { min: 0, max: 100, precision: 0 },
  reasoning: "Matches expected output",
  passed: true,
  threshold: 80,
  confidence: 0.99,
  metadata: {},
  computeTime: 120,
  error: undefined
};

const aggregatedScores: AggregatedScores = {
  scores: [scoreResult],
  overallScore: 95,
  aggregationMethod: "maximum",
  passed: true,
  totalComputeTime: 120,
  timestamp: 1700000000000,
  correlationId: "corr-1"
};

const generator = createReportGenerator({
  format: "markdown",
  includeReasoning: true,
  includeMetadata: false,
  includeTiming: true
});

console.log("Aggregated scores:", JSON.stringify(aggregatedScores));
console.log("Report generator config:", JSON.stringify(generator));
console.log("Supported report formats:", JSON.stringify(Object.keys(Reports)));
