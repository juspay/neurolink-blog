---
layout: post
title: 'Building Automated Research Pipelines with the Autoresearch Module'
date: '2026-12-10 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - autoresearch
author: neurolink
description: >-
  Set up an autoresearch worker that runs a command on a repository, parses the metric it prints, and records the results.
image:
  path: /assets/img/posts/automated-research-pipelines-autoresearch/hero.png
  alt: "Hero image for Building Automated Research Pipelines with the Autoresearch Module"
toc: true
pin: false
---

Set up an autoresearch worker that runs a command on a repository, parses the metric it prints, and records the results. The examples demonstrate configuring tools using `createResearchTools`, initializing a `ResearchWorker`, running a command with `ExperimentRunner`, and parsing logs to record output with `ResultRecorder`.

## Configuring Research Tools

To build a research pipeline, begin by creating the necessary tools. The `createResearchTools` function requires dependencies like `RepoPolicy`, `ResearchStateStore`, `ExperimentRunner`, and `ResultRecorder`. The example below makes a fresh temporary folder with `fs.mkdtemp` for the repository and the state file. It passes a `ResearchConfig` object to instantiate the dependencies, defining properties like `runCommand`, `timeoutMs`, `branchPrefix`, `maxExperiments`, and `thinkingLevel`. At the end, it removes the folder.

```typescript
import { createResearchTools, getAllResearchToolNames, RepoPolicy, ResearchStateStore, ExperimentRunner, ResultRecorder } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "autoresearch-tools-"));

const config: ResearchConfig = {
  repoPath: tmpDir,
  programPath: path.join(tmpDir, "run.sh"),
  mutablePaths: ["src/"],
  immutablePaths: ["package.json"],
  resultsPath: path.join(tmpDir, "results.tsv"),
  statePath: path.join(tmpDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tmpDir, "run.log"),
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+\\.\\d+)"
  },
  memoryMetric: undefined,
  timeoutMs: 10000,
  branchPrefix: "experiment/",
  provider: undefined,
  model: undefined,
  maxExperiments: 10,
  thinkingLevel: "low"
};

const repoPolicy = new RepoPolicy(config);
const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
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

console.log("Configured tools count:", Object.keys(tools).length);
console.log("Has tool names:", toolNames.length > 0);

await fs.rm(tmpDir, { recursive: true, force: true });
```

```text
Configured tools count: 12
Has tool names: true
```

The output shows a count of 12 configured tools. Calling `getAllResearchToolNames` returns an array of strings, and the output shows a `true` value for having tool names.

## Initializing the Research Worker

The `ResearchWorker` coordinates the experiment cycle. When initializing the worker, you can give `mutablePaths` and `statePath` as paths relative to `repoPath`. The example makes a fresh temporary folder with `fs.mkdtemp` for the repository and the state file, and removes the folder at the end.

```typescript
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
```

```text
Worker statePath relative: true
Initial state is null: true
```

The output shows that `worker.getConfig()` resolves the configuration, keeping `statePath` relative. It also shows that calling `load()` on the `ResearchStateStore` returns `null` for the initial state.

## Running an Experiment

The `ExperimentRunner` executes the configured command. You use `resolveConfig` to build the full configuration. The `run` method returns a promise that resolves to an `ExperimentSummary`. When inspecting the summary, check `summary.timedOut` before `summary.crashed`, and print only what the declared return type of `run()` says.

```typescript
import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

const config = resolveConfig({
  repoPath: "/tmp/repo",
  mutablePaths: ["src/"],
  runCommand: "npm test",
  metric: {
    name: "score",
    direction: "higher",
    pattern: "Score: (\\d+)"
  }
});

const runner = new ExperimentRunner(config);
const summary = await runner.run();

if (summary.timedOut) {
  console.log("Experiment timed out.");
} else if (summary.crashed) {
  console.log("Experiment crashed.");
} else {
  console.log("Metric:", summary.metric);
  console.log("Memory Value:", summary.memoryValue);
  console.log("Training Seconds:", summary.trainingSeconds);
  console.log("Raw Tail:", summary.rawTail);
}
```

This example compiles to verify the types but is not executed here. It shows the structure of the `ExperimentSummary` object returned by the runner, which includes properties like `metric`, `memoryValue`, `trainingSeconds`, and `rawTail`.

## Recording Results

After an experiment completes, the `ResultRecorder` handles saving the metrics. The example makes a fresh temporary folder with `fs.mkdtemp`, gives `programPath`, `resultsPath`, `statePath` and `logPath` as paths relative to `repoPath`, and removes the folder at the end. It calls `ensureResultsFile` to create the file if it does not exist, then uses `readAll` to retrieve the records. The `parseExperimentSummary` function extracts the metric from a log string.

```typescript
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
```

```text
Initial records count: 0
Summary metric: 85
Summary crashed: false
```

The output shows the initial records count is 0. Parsing the log content returns the metric value of 85 and shows `crashed` is `false`.

## API Summary

The examples use the following APIs from the `@juspay/neurolink/autoresearch` module:

- `createResearchTools`: Constructs the tools for the research pipeline.
- `getAllResearchToolNames`: Provides the list of available tool names.
- `RepoPolicy`: Checks file paths and git commits against the configuration.
- `ResearchWorker`: Manages the experiment cycle and tracks the current phase.
- `ResearchStateStore`: Manages persistence of the research state.
- `ExperimentRunner`: Executes the command and limits its runtime, returning an `ExperimentSummary`.
- `resolveConfig`: Fills in missing configuration values to produce a complete `ResearchConfig`.
- `ResultRecorder`: Writes experiment metrics to a file and retrieves past records.
- `parseExperimentSummary`: Extracts metrics from log output to build an `ExperimentSummary`.

---

**Related posts:**

- [5 Reranking Strategies for Production RAG Pipelines](/posts/rag-reranking-strategies/)
- [Generating 10,000 Descriptions a Day: Cost-Optimized Content Pipelines](/posts/generating-10k-descriptions-cost-optimized-pipelines/)
- [Building Auditable AI Pipelines: HITL, Guardrails, and Observability for Regulated Industries](/posts/auditable-ai-pipelines/)
