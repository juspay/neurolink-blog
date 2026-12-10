// run
import {
  createResearchTools,
  getAllResearchToolNames,
  RepoPolicy,
  ResearchStateStore,
  ExperimentRunner,
  ResultRecorder
} from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";

const config: ResearchConfig = {
  repoPath: "/tmp/repo",
  programPath: "run.sh",
  mutablePaths: ["src"],
  immutablePaths: ["package.json"],
  resultsPath: "results.tsv",
  statePath: "state.json",
  runCommand: "./run.sh",
  logPath: "run.log",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)"
  },
  memoryMetric: undefined,
  timeoutMs: 10000,
  branchPrefix: "auto/",
  provider: undefined,
  model: undefined,
  maxExperiments: undefined,
  thinkingLevel: undefined
};

const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
const repoPolicy = new RepoPolicy(config);
const runner = new ExperimentRunner(config);
const recorder = new ResultRecorder(config);

const tools = createResearchTools({
  config,
  stateStore,
  repoPolicy,
  runner,
  recorder
});

const toolNames = getAllResearchToolNames();
console.log("All tool names:", JSON.stringify(toolNames));
console.log("Created tools count:", Object.keys(tools).length);
