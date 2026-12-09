// run
import { ResearchWorker, ResearchStateStore } from "@juspay/neurolink/autoresearch";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = os.tmpdir();

const worker = new ResearchWorker({
  repoPath: tempDir,
  mutablePaths: ["src/"],
  runCommand: "npm test",
  metric: {
    name: "latency",
    direction: "lower",
    pattern: "Latency: ([0-9]+)ms"
  },
  statePath: path.join(tempDir, "state.json")
});

const config = worker.getConfig();
console.log("Worker metric name:", config.metric.name);
console.log("Worker run command:", config.runCommand);

const stateStore = new ResearchStateStore(config.repoPath, config.statePath);

const state = await stateStore.load();
console.log("Initial state loaded:", state === null ? "null" : "exists");

const tools = worker.getTools();
console.log("Worker tools configured:", Object.keys(tools).length > 0 ? "yes" : "no");
