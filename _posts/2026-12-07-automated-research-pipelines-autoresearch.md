---
layout: post
title: "Building Automated Research Pipelines with the Autoresearch Module"
date: '2026-12-07 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - autoresearch
author: neurolink
description: "Set up an autoresearch worker that parses metrics from a log and initializes an empty results file."
image:
  path: /assets/img/posts/automated-research-pipelines-autoresearch/hero.png
  alt: "Hero image for Building Automated Research Pipelines with the Autoresearch Module"
toc: true
pin: false
---

Set up an autoresearch worker that runs a command on a repository, parses the metric it prints, and records the results. This post uses `@juspay/neurolink/autoresearch` to configure a worker, check repository paths, parse a log, and initialize an empty results file.

## Configuring Research Tools

To prepare an automated experiment, you provide a `ResearchConfig` object that defines the repository path, which directories are mutable, and the metric to track. The `createResearchTools` function takes this configuration along with dependencies like `ResearchStateStore`, `RepoPolicy`, `ExperimentRunner`, and `ResultRecorder` to return a `Record<string, Tool>`.

```typescript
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
```

```text
Available research tools: found
Configured tools count: some
Is src/index.ts write allowed? true
Is tests/test.ts write allowed? false
```

The output confirms that `getAllResearchToolNames` returns an array of available tools. It also demonstrates `RepoPolicy`. The `isWriteAllowed` method returns `true` for `src/index.ts` because it is in `mutablePaths`, and `false` for `tests/test.ts` because it is in `immutablePaths`.

## Initializing the Research Worker

The `ResearchWorker` class orchestrates the experiment cycle. You can initialize it with a partial configuration that includes the `runCommand` and the `metric` details.

```typescript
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
```

```text
Worker metric name: latency
Worker run command: npm test
Initial state loaded: null
Worker tools configured: yes
```

The output shows `getConfig` returning the complete `ResearchConfig` with the `latency` metric. Calling `load` returns `null` because no state exists yet. Finally, `getTools` returns a populated record of tools.

## Running an Experiment

The `ExperimentRunner` class executes the command. You can use `resolveConfig` to build the full configuration from a partial input.

```typescript
import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

export async function runExperiment(): Promise<void> {
  const config = resolveConfig({
    repoPath: "/path/to/repo",
    mutablePaths: ["src/"],
    runCommand: "npm run benchmark",
    metric: {
      name: "throughput",
      direction: "higher",
      pattern: "Throughput: ([0-9.]+) ops/sec"
    }
  });

  const runner = new ExperimentRunner(config);
  
  const summary = await runner.run();
  
  if (summary.crashed) {
    console.log("Experiment crashed");
  } else if (summary.timedOut) {
    console.log("Experiment timed out");
  } else {
    console.log("Metric value:", summary.metric);
    console.log("Memory value:", summary.memoryValue);
  }
}
```

The `run` method returns a `Promise<ExperimentSummary>`. The `ExperimentSummary` type includes boolean flags like `crashed` and `timedOut`, along with `metric` and `memoryValue` properties.

## Recording Results

After an experiment runs, you parse its log and record the outcome. The `parseExperimentSummary` function takes the log content and the `MetricConfig` to extract the metric value. The `ResultRecorder` class manages the output file.

```typescript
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
```

```text
Parsed crashed: false
Parsed metric: 95.5
Total records in file: 0
```

The output shows that `parseExperimentSummary` successfully extracts the `95.5` metric from the log and sets `crashed` to `false`. The `ensureResultsFile` method creates the results file if it does not exist. Calling `readAll` returns an empty array, confirming that the file has `0` records.

## APIs Used

- `createResearchTools`: Returns a `Record<string, Tool>`.
- `getAllResearchToolNames`: Returns an array of available tool names.
- `RepoPolicy`: Enforces path rules; `isWriteAllowed` returns `true` if a path is within `mutablePaths` and NOT in `immutablePaths`.
- `ResearchWorker`: Orchestrates experiments and emits events like `autoresearch:initialized`.
- `ResearchStateStore`: Manages persisted state; `load` returns a `Promise<ResearchState | null>`.
- `ExperimentRunner`: Runs the experiment with hard timeout, returns summary.
- `resolveConfig`: Builds a full `ResearchConfig` from a partial configuration.
- `ResultRecorder`: Manages results; `ensureResultsFile` creates the results file with a header if it does not exist, and `readAll` reads all records.
- `parseExperimentSummary`: Parses a log string to return an `ExperimentSummary`.

---

**Related posts:**

- [5 Reranking Strategies for Production RAG Pipelines](/posts/rag-reranking-strategies/)
- [Generating 10,000 Descriptions a Day: Cost-Optimized Content Pipelines](/posts/generating-10k-descriptions-cost-optimized-pipelines/)
- [Building Auditable AI Pipelines: HITL, Guardrails, and Observability for Regulated Industries](/posts/auditable-ai-pipelines/)
