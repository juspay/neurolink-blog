// run
import { ResearchStateStore, resolveConfig } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "neurolink-state-"));

const config = resolveConfig({
  repoPath: tempDir,
  mutablePaths: ["src/index.ts"],
  runCommand: "npm test",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  }
});

console.log("Config metric name:", config.metric.name);

const store = new ResearchStateStore(config.repoPath, config.statePath);

try {
  await store.initialize("experiment-1", "main");
  console.log("State initialized successfully");
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.log("Initialization error:", msg.split(tempDir).join("/mock/repo"));
}

fs.rmSync(tempDir, { recursive: true, force: true });
