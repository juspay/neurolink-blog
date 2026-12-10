// run
import { createResearchTools, getAllResearchToolNames, RepoPolicy, ResearchStateStore, ExperimentRunner, ResultRecorder } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "autoresearch-tools-"));

const config: ResearchConfig = {
  repoPath: tmpDir,
  programPath: path.join(tmpDir, "run.sh"),
  mutablePaths: ["src/"],
  immutablePaths: ["package.json"],
  resultsPath: path.join(tmpDir, "results.tsv"),
  statePath: path.join(tmpDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tmpDir, "run.log"),
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+\\.\\d+)"
  },
  memoryMetric: undefined,
  timeoutMs: 10000,
  branchPrefix: "experiment/",
  provider: undefined,
  model: undefined,
  maxExperiments: 10,
  thinkingLevel: "low"
};

const repoPolicy = new RepoPolicy(config);
const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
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

console.log("Configured tools count:", Object.keys(tools).length);
console.log("Has tool names:", toolNames.length > 0);

await fs.rm(tmpDir, { recursive: true, force: true });
