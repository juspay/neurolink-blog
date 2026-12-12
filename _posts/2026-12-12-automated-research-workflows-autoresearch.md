---
layout: post
title: 'Running Autonomous Experiments with the Autoresearch Module'
date: '2026-12-12 10:00:00 +0530'
categories:
  - Tutorial
  - Engineering
tags:
  - neurolink
  - autoresearch
  - experiments
author: neurolink
description: >-
  Configure a research state store, initialize a worker with 12 tools, compile system prompts, and set up an experiment runner.
image:
  path: /assets/img/posts/automated-research-workflows-autoresearch/hero.png
  alt: "Hero image for Running Autonomous Experiments with the Autoresearch Module"
toc: true
pin: false
---

A default `ResearchWorker` loads 12 tools before you configure anything. The `"propose"` phase forces one of them, `"research_get_context"`.

This post sets up the pieces of an autonomous research run: the state, the worker and its tools, and the prompts.

No example here runs an experiment. The last one only compiles against `ExperimentRunner` and `ResultRecorder`.

The `@juspay/neurolink/autoresearch` module exports `ResearchStateStore`, `resolveConfig`, `ResearchWorker`, `createResearchTools`, `PromptCompiler`, `getPhaseToolPolicy`, `ExperimentRunner`, and `ResultRecorder`.

## Configure research state

`resolveConfig` requires a `metric` object. This object includes a `name`, a `direction`, and a `pattern`.

The configuration also defines `repoPath`, `mutablePaths`, and a `runCommand`.

`ResearchStateStore` takes `repoPath` and `statePath` from this configuration. Calling `initialize` requires a tag and a branch name.

```typescript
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
```

```text
Config metric name: accuracy
State initialized successfully
```

The console prints `"accuracy"` as the metric name. The state initializes for the `"experiment-1"` tag on the `"main"` branch.

## Initialize the research worker

`ResearchWorker` accepts the configuration and provides access to the tools record. Calling `getTools` returns the default tool set.

`createResearchTools` accepts raw dependencies to build custom tools. These dependencies include the configuration, state store, runner, and recorder.

A type guard checks if the raw dependencies match the `ResearchToolsDeps` type.

```typescript
import { 
  ResearchWorker, 
  createResearchTools, 
  ResearchStateStore, 
  ExperimentRunner, 
  ResultRecorder 
} from "@juspay/neurolink/autoresearch";
import type { ResearchToolsDeps } from "@juspay/neurolink";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "neurolink-worker-"));

const worker = new ResearchWorker({
  repoPath: tempDir,
  mutablePaths: ["src/index.ts"],
  runCommand: "npm test",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  }
});

console.log("Worker config metric:", worker.getConfig().metric.name);

try {
  const tools = worker.getTools();
  console.log("Worker tools count:", Object.keys(tools).length);
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.log("Worker getTools error:", msg.split(tempDir).join("/mock/repo"));
}

const config = worker.getConfig();
const stateStore = new ResearchStateStore(config.repoPath, config.statePath);
const runner = new ExperimentRunner(config);
const recorder = new ResultRecorder(config);

function isResearchToolsDeps(value: unknown): value is ResearchToolsDeps {
  return typeof value === "object" && value !== null;
}

const rawDeps: unknown = {
  config,
  stateStore,
  runner,
  recorder,
  repoPolicy: {} 
};

if (isResearchToolsDeps(rawDeps)) {
  try {
    const customTools = createResearchTools(rawDeps);
    console.log("Custom tools count:", Object.keys(customTools).length);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.log("createResearchTools error:", msg.split(tempDir).join("/mock/repo"));
  }
}

fs.rmSync(tempDir, { recursive: true, force: true });
```

```text
Worker config metric: accuracy
Worker tools count: 12
Custom tools count: 12
```

Calling `getTools` returns 12 tools. Passing raw dependencies to `createResearchTools` yields the same count of 12 custom tools.

## Compile experiment prompts

`PromptCompiler` requires a configuration with `provider`, `model`, `maxExperiments`, and `thinkingLevel`. The compiler builds prompts based on these settings. `buildSystemPrompt` reads a file to construct the system prompt.

`getPhaseToolPolicy` accepts an `ExperimentPhase` and returns a `PhaseToolPolicy`. The policy defines the active tools and any forced tool for that phase.

```typescript
import { PromptCompiler, getPhaseToolPolicy } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "neurolink-prompt-"));

const compiler = new PromptCompiler({
  repoPath: tempDir,
  programPath: path.join(tempDir, "program.md"),
  mutablePaths: ["src/index.ts"],
  immutablePaths: [],
  resultsPath: path.join(tempDir, "results.tsv"),
  statePath: path.join(tempDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tempDir, "research.log"),
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  },
  memoryMetric: undefined,
  timeoutMs: 60000,
  branchPrefix: "experiment-",
  provider: "openai",
  model: "gpt-4",
  maxExperiments: 10,
  thinkingLevel: "medium"
});

fs.writeFileSync(path.join(tempDir, "program.md"), "# System Prompt\nBe a good AI.");

try {
  const systemPrompt = await compiler.buildSystemPrompt();
  console.log("System prompt start:", systemPrompt.substring(0, 10));
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.log("buildSystemPrompt error:", msg.split(tempDir).join("/mock/repo"));
}

const policy = getPhaseToolPolicy("propose");
console.log("Phase propose forced tool:", policy.forcedTool ?? "none");

fs.rmSync(tempDir, { recursive: true, force: true });
```

```text
System prompt start: You are an
Phase propose forced tool: research_get_context
```

`buildSystemPrompt` starts the prompt with `"You are an"`. Calling `getPhaseToolPolicy` for the `"propose"` phase returns `"research_get_context"` as the forced tool.

## Run the experiment recorder

`ExperimentRunner` and `ResultRecorder` accept the configuration object. Three methods are async:

- `ensureResultsFile` returns a promise.
- `run` returns a promise of an experiment summary.
- `getStats` returns a promise of the experiment statistics.

```typescript
import { ExperimentRunner, ResultRecorder } from "@juspay/neurolink/autoresearch";
import type { ResearchConfig } from "@juspay/neurolink";

const config: ResearchConfig = {
  repoPath: "/repo",
  programPath: "/repo/program.md",
  mutablePaths: ["src/index.ts"],
  immutablePaths: [],
  resultsPath: "/repo/results.tsv",
  statePath: "/repo/state.json",
  runCommand: "npm test",
  logPath: "/repo/research.log",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  },
  memoryMetric: undefined,
  timeoutMs: 60000,
  branchPrefix: "experiment-",
  provider: "openai",
  model: "gpt-4",
  maxExperiments: 10,
  thinkingLevel: "low"
};

const runner = new ExperimentRunner(config);
const recorder = new ResultRecorder(config);

async function runAndRecord(): Promise<void> {
  try {
    await recorder.ensureResultsFile();
    const summary = await runner.run();
    console.log("Experiment summary:", summary);
    
    const stats = await recorder.getStats();
    console.log("Stats:", stats);
  } catch (error) {
    console.log("Error:", error instanceof Error ? error.message : String(error));
  }
}

runAndRecord().catch(console.error);
```

## API summary

- `ResearchStateStore`: Initializes and updates the research state.
- `resolveConfig`: Resolves a partial configuration into a complete configuration.
- `ResearchWorker`: Runs an experiment cycle and returns the configuration.
- `createResearchTools`: Constructs the tool record from the runner, recorder, and state store.
- `PromptCompiler`: Builds the system prompt and the per-cycle prompt.
- `getPhaseToolPolicy`: Returns the tool policy for a given phase.
- `ExperimentRunner`: Runs the experiment and returns a summary.
- `ResultRecorder`: Appends records and returns summary statistics.

---

**Related posts:**

- [Customizing Metadata Extraction in RAG Pipelines](/posts/customizing-metadata-extraction-rag/)
- [Building Automated Research Pipelines with the Autoresearch Module](/posts/automated-research-pipelines-autoresearch/)
