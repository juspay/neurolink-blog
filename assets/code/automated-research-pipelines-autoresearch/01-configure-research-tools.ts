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
import * as path from "node:path";
import * as os from "node:os";

const tempDir = os.tmpdir();

const config: ResearchConfig = {
  repoPath: tempDir,
  programPath: path.join(tempDir, "main.ts"),
  mutablePaths: ["src/"],
  immutablePaths: ["tests/"],
  resultsPath: path.join(tempDir, "results.tsv"),
  statePath: path.join(tempDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tempDir, "run.log"),
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: ([0-9.]+)"
  },
  timeoutMs: 10000,
  branchPrefix: "auto-res-"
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

console.log("Available research tools:", toolNames.length > 0 ? "found" : "none");
console.log("Configured tools count:", Object.keys(tools).length > 0 ? "some" : "none");
console.log("Is src/index.ts write allowed?", repoPolicy.isWriteAllowed("src/index.ts"));
console.log("Is tests/test.ts write allowed?", repoPolicy.isWriteAllowed("tests/test.ts"));
