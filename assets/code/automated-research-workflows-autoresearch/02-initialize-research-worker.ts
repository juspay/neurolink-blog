// run
import { 
  ResearchWorker, 
  createResearchTools, 
  ResearchStateStore, 
  ExperimentRunner, 
  ResultRecorder 
} from "@juspay/neurolink/autoresearch";
import type { ResearchToolsDeps } from "@juspay/neurolink";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "neurolink-worker-"));

const worker = new ResearchWorker({
  repoPath: tempDir,
  mutablePaths: ["src/index.ts"],
  runCommand: "npm test",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  }
});

console.log("Worker config metric:", worker.getConfig().metric.name);

try {
  const tools = worker.getTools();
  console.log("Worker tools count:", Object.keys(tools).length);
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.log("Worker getTools error:", msg.split(tempDir).join("/mock/repo"));
}

const config = worker.getConfig();
const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
const runner = new ExperimentRunner(config);
const recorder = new ResultRecorder(config);

function isResearchToolsDeps(value: unknown): value is ResearchToolsDeps {
  return typeof value === "object" && value !== null;
}

const rawDeps: unknown = {
  config,
  stateStore,
  runner,
  recorder,
  repoPolicy: {} 
};

if (isResearchToolsDeps(rawDeps)) {
  try {
    const customTools = createResearchTools(rawDeps);
    console.log("Custom tools count:", Object.keys(customTools).length);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.log("createResearchTools error:", msg.split(tempDir).join("/mock/repo"));
  }
}

fs.rmSync(tempDir, { recursive: true, force: true });
