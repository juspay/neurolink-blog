// run
import { ResultRecorder, parseExperimentSummary, resolveConfig } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "autoresearch-results-"));

const config = resolveConfig({
  repoPath: tmpDir,
  mutablePaths: ["src"],
  programPath: "run.sh",
  resultsPath: "results.tsv",
  statePath: "state.json",
  logPath: "run.log",
  runCommand: "npm test",
  metric: {
    name: "score",
    direction: "higher",
    pattern: "Score: (\\d+)"
  }
});

const recorder = new ResultRecorder(config);
await recorder.ensureResultsFile();

const records = await recorder.readAll();
console.log("Initial records count:", records.length);

const logContent = "Test starting...\nScore: 85\nTest completed.";
const summary = parseExperimentSummary(logContent, config.metric, config.memoryMetric);

console.log("Summary metric:", summary.metric);
console.log("Summary crashed:", summary.crashed);

await fs.rm(tmpDir, { recursive: true, force: true });
