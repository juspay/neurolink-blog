---
layout: post
title: "Building Automated Research Pipelines with the Autoresearch Module"
date: '2026-12-06 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - autoresearch
author: neurolink
description: "Deploy autonomous research workers that systematically investigate topics using ResearchWorker and ExperimentRunner."
image:
  path: /assets/img/posts/automated-research-pipelines-autoresearch/hero.png
---

Deploy autonomous research workers that can systematically investigate topics and compile findings. This tutorial covers configuring tools, initializing state, running experiments, and recording results using the `@juspay/neurolink/autoresearch` module.

## Configuring Research Tools

To begin, you provide tools for the research worker. The `getAllResearchToolNames` function returns an array of available tool names. The `createResearchTools` function accepts `ResearchToolsDeps` and returns a `Record<string, Tool>`.

```typescript
import { getAllResearchToolNames, createResearchTools } from '@juspay/neurolink/autoresearch';
import type { ResearchToolsDeps } from '@juspay/neurolink';

const names = getAllResearchToolNames();
console.log("Research tools available:", names.length > 0);

export function configureTools(deps: ResearchToolsDeps) {
  return createResearchTools(deps);
}
```

```text
Research tools available: true
```

The output shows that the names array length is greater than `0`.

## Initializing the Research Worker

You instantiate the `ResearchStateStore` with a repository path (`'./repo'`) and a state file path (`'./state.json'`).

Next, define a `MetricConfig` to measure success. Here, the metric is named `'coverage'`, the direction is `'maximize'`, and the pattern is `'Coverage: ([0-9.]+)%'`.

The `ResearchWorker` class takes a configuration object containing `repoPath`, `mutablePaths` (such as `'src/**/*.ts'`), `runCommand`, and `metric`.

```typescript
import { ResearchWorker, ResearchStateStore } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const store = new ResearchStateStore('./repo', './state.json');
console.log("State store created");

const metric: MetricConfig = {
  name: 'coverage',
  direction: 'maximize' as MetricConfig['direction'],
  pattern: 'Coverage: ([0-9.]+)%'
};

const worker = new ResearchWorker({
  repoPath: './repo',
  mutablePaths: ['src/**/*.ts'],
  runCommand: 'npm run test:coverage',
  metric
});

console.log("Worker initialized for command:", worker.getConfig().runCommand);

export {};
```

```text
State store created
Worker initialized for command: npm run test:coverage
```

The output confirms the state store is created and the worker is initialized for the `'npm run test:coverage'` command.

## Running an Experiment

To run an experiment, you configure an `ExperimentRunner`. First, define a `MetricConfig` with a `'minimize'` direction and a `'Latency: ([0-9]+)ms'` pattern for the `'latency'` metric.

Pass your configuration to `resolveConfig`, which returns a complete `ResearchConfig`. Instantiate the `ExperimentRunner` with this configuration. The `run` method runs the experiment with hard timeout, returns summary. It returns an `ExperimentSummary` object containing properties like `crashed` and `metric`.

```typescript
import { ExperimentRunner, resolveConfig } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const metric: MetricConfig = {
  name: 'latency',
  direction: 'minimize' as MetricConfig['direction'],
  pattern: 'Latency: ([0-9]+)ms'
};

const config = resolveConfig({
  repoPath: './repo',
  mutablePaths: ['src/'],
  runCommand: 'npm run bench',
  metric
});

const runner = new ExperimentRunner(config);

export async function runExperiment() {
  const summary = await runner.run();
  console.log("Crashed:", summary.crashed);
  console.log("Metric:", summary.metric);
}
```

## Recording Results

After an experiment completes, you can parse logs and record the outcome. The `parseExperimentSummary` function takes the log content and a `MetricConfig`, returning an `ExperimentSummary`. In this example, the metric pattern is `'Score: ([0-9.]+)'`, the name is `'score'`, and the direction is `'maximize'`.

You instantiate the `ResultRecorder` class with a `ResearchConfig`.

```typescript
import { ResultRecorder, parseExperimentSummary, resolveConfig } from '@juspay/neurolink/autoresearch';
import type { MetricConfig } from '@juspay/neurolink';

const metric: MetricConfig = {
  name: 'score',
  direction: 'maximize' as MetricConfig['direction'],
  pattern: 'Score: ([0-9.]+)'
};

const logContent = `
Running tests...
Score: 98.5
Tests completed.
`;

const summary = parseExperimentSummary(logContent, metric);
console.log("Parsed score:", summary.metric);

const config = resolveConfig({
  repoPath: './repo',
  mutablePaths: [],
  runCommand: 'npm test',
  metric
});

const recorder = new ResultRecorder(config);
console.log("Result recorder initialized");

export {};
```

```text
Parsed score: 98.5
Result recorder initialized
```

The output shows the parsed score is `98.5` and the result recorder is initialized.

## API Summary

- `getAllResearchToolNames`: Returns an array of string tool names.
- `createResearchTools`: Accepts `ResearchToolsDeps` and returns a `Record<string, Tool>`.
- `ResearchStateStore`: Instantiated with a repository path and state path.
- `ResearchWorker`: Instantiated with a configuration object.
- `resolveConfig`: Accepts a partial configuration and returns a `ResearchConfig`.
- `ExperimentRunner`: Runs the experiment with hard timeout, returns summary.
- `parseExperimentSummary`: Accepts log content and a `MetricConfig`, returning an `ExperimentSummary`.
- `ResultRecorder`: Instantiated with a `ResearchConfig`.
