// run
import { ResultRecorder, parseExperimentSummary } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";
import * as os from "node:os";
import * as path from "node:path";
import * as fs from "node:fs/promises";

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "autoresearch-"));

const config: ResearchConfig = {
  repoPath: tempDir,
  programPath: path.join(tempDir, "main.ts"),
  mutablePaths: ["src/"],
  immutablePaths: [],
  resultsPath: path.join(tempDir, "results.tsv"),
  statePath: path.join(tempDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tempDir, "run.log"),
  metric: {
    name: "score",
    direction: "higher",
    pattern: "Score: ([0-9.]+)"
  },
  timeoutMs: 10000,
  branchPrefix: "auto-res-"
};

const logContent = `
Running tests...
Score: 95.5
Memory usage: 120MB
Tests completed.
`;

const summary = parseExperimentSummary(logContent, config.metric);

console.log("Parsed crashed:", summary.crashed);
console.log("Parsed metric:", summary.metric);

const recorder = new ResultRecorder(config);
await recorder.ensureResultsFile();

const records = await recorder.readAll();
console.log("Total records in file:", records.length);

await fs.rm(tempDir, { recursive: true, force: true });
