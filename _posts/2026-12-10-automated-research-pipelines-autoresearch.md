---
layout: post
title: 'Building Automated Research Pipelines with the Autoresearch Module'
date: '2026-12-10 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - autoresearch
  - pipeline
author: neurolink
description: >-
  Set up an autoresearch worker that runs a command on a repository, parses the metric it prints, and records the results.
image:
  path: /assets/img/posts/automated-research-pipelines-autoresearch/hero.png
  alt: "Hero image for Building Automated Research Pipelines with the Autoresearch Module"
toc: true
pin: false
---

This post shows how to set up an autoresearch worker that runs a command on a repository, parses the metric it prints, and records the results. You use the `@juspay/neurolink/autoresearch` module to configure tools, initialize a worker, run an experiment, and record the results to a file.

## Configuring Research Tools

The `createResearchTools` function builds a record of tools available to the worker. It requires a `ResearchToolsDeps` object, which includes a `ResearchConfig`, a `ResearchStateStore`, a `RepoPolicy`, an `ExperimentRunner`, and a `ResultRecorder`.

The `ResearchConfig` defines the environment. It includes fields such as `repoPath`, `programPath`, `mutablePaths`, `immutablePaths`, `resultsPath`, `statePath`, `runCommand`, and `logPath`. It also requires a `MetricConfig` to define the `name`, `direction`, and `pattern` of the metric to track. Other optional fields include `memoryMetric`, `timeoutMs`, `branchPrefix`, `provider`, `model`, `maxExperiments`, and `thinkingLevel`.

The `getAllResearchToolNames` function returns an array of the available tool names.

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

const config: ResearchConfig = {
  repoPath: "/tmp/repo",
  programPath: "run.sh",
  mutablePaths: ["src"],
  immutablePaths: ["package.json"],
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
console.log("All tool names:", JSON.stringify(toolNames));
console.log("Created tools count:", Object.keys(tools).length);
```

```text
All tool names: ["research_get_context","research_read_file","research_checkpoint","research_run_experiment","research_parse_log","research_record","research_accept","research_write_candidate","research_diff","research_commit_candidate","research_inspect_failure","research_revert"]
Created tools count: 12
```

The output shows that `createResearchTools` returns 12 tools, and `getAllResearchToolNames` lists the exact names of these 12 tools.

## Initializing the Research Worker

The `ResearchWorker` requires a partial configuration that includes `repoPath`, `mutablePaths`, `runCommand`, and `metric`. To isolate the environment, you make a fresh temporary folder with `fs.mkdtemp` for the repository and the state file. You give `mutablePaths` and `statePath` as paths relative to `repoPath`.

To clean up the environment, you remove the folder in a finally block so a failed run leaves nothing behind. You instantiate the `ResearchStateStore` using the `repoPath` and `statePath` returned by the `getConfig` method on the worker.

```typescript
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
```

```text
Worker config state path: state.json
Store instantiated successfully
```

The output confirms the `statePath` resolves to state.json and the store initializes successfully.

## Running an Experiment

The `ExperimentRunner` executes the command defined in the configuration. You pass a resolved configuration from `resolveConfig` to the `ExperimentRunner` constructor.

The `run` method returns an `ExperimentSummary`. The declared return type of `run` says the summary contains `timedOut`, `crashed`, `metric`, `memoryValue`, `trainingSeconds`, and `rawTail`. You check `summary.timedOut` before `summary.crashed` to determine the execution status, and print only what the declared return type of `run` says.

```typescript
import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

const config = resolveConfig({
  repoPath: "/tmp/repo",
  mutablePaths: ["src"],
  runCommand: "./run.sh",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)"
  }
});

const runner = new ExperimentRunner(config);
const summary = await runner.run();

if (summary.timedOut) {
  console.log("Experiment timed out");
} else if (summary.crashed) {
  console.log("Experiment crashed");
} else {
  console.log("Metric:", summary.metric);
  console.log("Memory:", summary.memoryValue);
  console.log("Training seconds:", summary.trainingSeconds);
  console.log("Raw tail:", JSON.stringify(summary.rawTail));
}
```

## Recording Results

The `ResultRecorder` appends experiment outcomes to a file. Similar to the worker initialization, you make a fresh temporary folder with `fs.mkdtemp`. You give `programPath`, `resultsPath`, `statePath`, and `logPath` as paths relative to `repoPath` in the `ResearchConfig`.

The `parseExperimentSummary` function extracts the metric from a log string using the `MetricConfig`. You call `ensureResultsFile` on the `ResultRecorder` to create the file if it does not exist. Then, you call `appendTsv` with one record that has all six fields: commit as a string, metric as a number, memoryGb as a number, status as the string keep, description as a string, and timestamp as an ISO string. You call `readAll` and print how many records there are, and remove the folder in a finally block so a failed run leaves nothing behind.

```typescript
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
```

```text
Parsed metric: 95
Records count: 1
```

The output shows the metric parsed as 95 and the records count is 1.

## API Summary

- `createResearchTools`: Returns a record of research tools.
- `getAllResearchToolNames`: Returns an array of available tool names.
- `RepoPolicy`: Returns true if a path is within `mutablePaths` and not in `immutablePaths` via `isWriteAllowed`, or returns true if a path is protected via `isProtected`.
- `ResearchWorker`: Initializes the configuration and state for the research environment.
- `ResearchStateStore`: Provides methods to load, save, initialize, and update the state.
- `ExperimentRunner`: Runs the experiment with a hard timeout and returns an `ExperimentSummary`.
- `resolveConfig`: Returns a complete `ResearchConfig` from a partial configuration.
- `ResultRecorder`: Creates the results file if it doesn't exist via `ensureResultsFile`, appends one TSV row via `appendTsv`, and reads all records via `readAll`.
- `parseExperimentSummary`: Returns an `ExperimentSummary` from a log string and a `MetricConfig`.

---

**Related posts:**

- [5 Reranking Strategies for Production RAG Pipelines](/posts/rag-reranking-strategies/)
- [Generating 10,000 Descriptions a Day: Cost-Optimized Content Pipelines](/posts/generating-10k-descriptions-cost-optimized-pipelines/)
- [Building Auditable AI Pipelines: HITL, Guardrails, and Observability for Regulated Industries](/posts/auditable-ai-pipelines/)
