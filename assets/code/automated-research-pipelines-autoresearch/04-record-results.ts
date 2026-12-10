// run
import { ResultRecorder, parseExperimentSummary } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "record-results-"));

try {
  const config: ResearchConfig = {
    repoPath: tmpDir,
    programPath: "run.sh",
    mutablePaths: ["src"],
    immutablePaths: [],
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

  const summary = parseExperimentSummary(
    "Accuracy: 95\nMemory: 1.5GB",
    config.metric
  );
  console.log("Parsed metric:", summary.metric);

  const recorder = new ResultRecorder(config);
  await recorder.ensureResultsFile();

  await recorder.appendTsv({
    commit: "a1b2c3d",
    metric: summary.metric ?? 95,
    memoryGb: 1.5,
    status: "keep",
    description: "Initial experiment",
    timestamp: "2024-01-01T00:00:00.000Z"
  });

  const records = await recorder.readAll();
  console.log("Records count:", records.length);
} finally {
  await fs.rm(tmpDir, { recursive: true, force: true });
}
