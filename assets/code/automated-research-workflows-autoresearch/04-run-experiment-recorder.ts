import { ExperimentRunner, ResultRecorder } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";

const config: ResearchConfig = {
  repoPath: "/repo",
  programPath: "/repo/program.md",
  mutablePaths: ["src/index.ts"],
  immutablePaths: [],
  resultsPath: "/repo/results.tsv",
  statePath: "/repo/state.json",
  runCommand: "npm test",
  logPath: "/repo/research.log",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  },
  memoryMetric: undefined,
  timeoutMs: 60000,
  branchPrefix: "experiment-",
  provider: "openai",
  model: "gpt-4",
  maxExperiments: 10,
  thinkingLevel: "low"
};

const runner = new ExperimentRunner(config);
const recorder = new ResultRecorder(config);

async function runAndRecord(): Promise<void> {
  try {
    await recorder.ensureResultsFile();
    const summary = await runner.run();
    console.log("Experiment summary:", summary);
    
    const stats = await recorder.getStats();
    console.log("Stats:", stats);
  } catch (error) {
    console.log("Error:", error instanceof Error ? error.message : String(error));
  }
}

runAndRecord().catch(console.error);
