// run
import { ResearchWorker, ResearchStateStore } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "autoresearch-worker-"));

const worker = new ResearchWorker({
  repoPath: tmpDir,
  mutablePaths: ["src"],
  statePath: "state.json",
  runCommand: "npm run benchmark",
  metric: {
    name: "latency",
    direction: "lower",
    pattern: "Latency: (\\d+)ms"
  }
});

const config = worker.getConfig();
console.log("Worker statePath relative:", config.statePath === "state.json");

const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
const state = await stateStore.load();
console.log("Initial state is null:", state === null);

await fs.rm(tmpDir, { recursive: true, force: true });
