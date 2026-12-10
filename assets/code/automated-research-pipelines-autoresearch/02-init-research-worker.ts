// run
import { ResearchWorker, ResearchStateStore } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "research-worker-"));

try {
  const worker = new ResearchWorker({
    repoPath: tmpDir,
    mutablePaths: ["src"],
    runCommand: "echo 'test'",
    metric: {
      name: "score",
      direction: "higher",
      pattern: "Score: (\\d+)"
    },
    statePath: "state.json"
  });

  const config = worker.getConfig();
  console.log("Worker config state path:", config.statePath);
  
  const store = new ResearchStateStore(config.repoPath, config.statePath);
  console.log("Store instantiated successfully");
} finally {
  await fs.rm(tmpDir, { recursive: true, force: true });
}
