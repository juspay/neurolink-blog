---
layout: post
title: 'Building Custom Report Generators with Data Streams in NeuroLink'
date: '2026-12-10 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - streaming
  - reports
author: neurolink
description: >-
  Learn how to build report data, configure a report generator, and stream data to a frontend with NeuroLink's data stream APIs.
image:
  path: /assets/img/posts/custom-report-generation-data-streams/hero.png
  alt: "Hero image for Building Custom Report Generators with Data Streams in NeuroLink"
toc: true
pin: false
---

Learn how to build report data, configure a report generator, and stream data to a frontend with NeuroLink's data stream APIs. The examples show how to format scoring data, write stream chunks, pipe an `AsyncIterable` to a stream response, and inspect stream abort errors.

## Initializing the report generator

The SDK provides the `ScoreResult` and `AggregatedScores` types to structure evaluation data. A `ScoreResult` records an individual score, such as `"accuracy"`, with a `score` of `95`, a `threshold` of `80`, and `passed` set to `true`. An `AggregatedScores` object gathers these results into an array of `scores` and applies an `aggregationMethod` like `"maximum"`.

To format this data, configure a generator with `createReportGenerator`. The configuration accepts a `format` of `"markdown"`, and boolean flags such as `includeReasoning`, `includeMetadata`, and `includeTiming`.

```typescript
import { createReportGenerator, Reports } from "@juspay/neurolink";
import type { AggregatedScores, ScoreResult } from "@juspay/neurolink";

const scoreResult: ScoreResult = {
  scorerId: "s-1",
  scorerName: "accuracy",
  score: 95,
  normalizedScore: 0.95,
  scale: { min: 0, max: 100, precision: 0 },
  reasoning: "Matches expected output",
  passed: true,
  threshold: 80,
  confidence: 0.99,
  metadata: {},
  computeTime: 120,
  error: undefined
};

const aggregatedScores: AggregatedScores = {
  scores: [scoreResult],
  overallScore: 95,
  aggregationMethod: "maximum",
  passed: true,
  totalComputeTime: 120,
  timestamp: 1700000000000,
  correlationId: "corr-1"
};

const generator = createReportGenerator({
  format: "markdown",
  includeReasoning: true,
  includeMetadata: false,
  includeTiming: true
});

console.log("Aggregated scores:", JSON.stringify(aggregatedScores));
console.log("Report generator config:", JSON.stringify(generator));
console.log("Supported report formats:", JSON.stringify(Object.keys(Reports)));
```

```text
Aggregated scores: {"scores":[{"scorerId":"s-1","scorerName":"accuracy","score":95,"normalizedScore":0.95,"scale":{"min":0,"max":100,"precision":0},"reasoning":"Matches expected output","passed":true,"threshold":80,"confidence":0.99,"metadata":{},"computeTime":120}],"overallScore":95,"aggregationMethod":"maximum","passed":true,"totalComputeTime":120,"timestamp":1700000000000,"correlationId":"corr-1"}
Report generator config: {"_config":{"format":"markdown","includeReasoning":true,"includeMetadata":false,"includeTiming":true}}
Supported report formats: ["text","json","markdown","html"]
```

The output shows the `AggregatedScores` object serialized as JSON, with a total compute time of `120` milliseconds and a correlation ID of `"corr-1"`. The generator configuration stores the format and inclusion flags in a `"_config"` property. The `Reports` object contains the supported report formats: `"text"`, `"json"`, `"markdown"`, and `"html"`.

## Setting up the stream writer

To send data, create a `DataStreamWriter` with `createDataStreamWriter`. The configuration requires a `write` function to process each chunk and an optional `close` function. You can set the `format` to `"ndjson"` and `includeTimestamps` to `false`.

The writer provides methods to send specific data chunks, such as `writeTextStart`, `writeTextDelta`, and `writeTextEnd`. You can also extend the `BaseDataStreamWriter` class to build a custom writer and track when it closes.

```typescript
import { createDataStreamWriter } from "@juspay/neurolink";
import { BaseDataStreamWriter } from "@juspay/neurolink/server";

const chunks: string[] = [];

const writer = createDataStreamWriter({
  write: (chunk: string) => {
    chunks.push(chunk);
  },
  close: () => {
    chunks.push("[CLOSED]");
  },
  format: "ndjson",
  includeTimestamps: false
});

await writer.writeTextStart("msg-1");
await writer.writeTextDelta("msg-1", "Hello stream");
await writer.writeTextEnd("msg-1");
await writer.close();

console.log("Stream writer output:", JSON.stringify(chunks));

class CustomBaseWriter extends BaseDataStreamWriter {
  doClose(): void {}
}

const baseWriter = new CustomBaseWriter();
let isHandlerCalled = false;

baseWriter.onClose(() => {
  isHandlerCalled = true;
});

baseWriter.close();

console.log("Base writer closed status:", baseWriter.isClosed());
console.log("Base writer handler called:", isHandlerCalled);
```

```text
Stream writer output: ["{\"type\":\"text-start\",\"id\":\"msg-1\",\"timestamp\":0,\"data\":{\"id\":\"msg-1\"}}\n","{\"type\":\"text-delta\",\"id\":\"msg-1\",\"timestamp\":0,\"data\":{\"id\":\"msg-1\",\"delta\":\"Hello stream\"}}\n","{\"type\":\"text-end\",\"id\":\"msg-1\",\"timestamp\":0,\"data\":{\"id\":\"msg-1\"}}\n","[CLOSED]"]
Base writer closed status: true
Base writer handler called: true
```

The output shows the JSON structure of the `"ndjson"` stream. The `writeTextStart` method writes a `"text-start"` chunk for `"msg-1"`. The `writeTextDelta` method writes a `"text-delta"` chunk containing `"Hello stream"`, and `writeTextEnd` writes a `"text-end"` chunk. Calling `close` triggers the configured close function, appending `"[CLOSED]"`. For the `BaseDataStreamWriter` instance, `isClosed()` returns `true` and the `onClose` handler is called.

## Connecting the data stream

You can pipe an `AsyncIterable` to a `DataStreamResponse` using `pipeAsyncIterableToDataStream`. The `DataStreamResponse` accepts a `contentType` of `"text/event-stream"` and an `includeTimestamps` flag.

The pipe reads the whole iterable and closes the stream before it resolves, so a handler that awaits it holds every chunk until the end. It suits a small, finished iterable, not a live stream to a client. Do not call `finish` afterwards, because the pipe has already finished the stream.

```typescript
import { pipeAsyncIterableToDataStream } from "@juspay/neurolink";
import { DataStreamResponse } from "@juspay/neurolink/server";

async function *generateData(): AsyncIterable<string> {
  yield "chunk 1";
  yield "chunk 2";
}

export async function handleStreamRequest(): Promise<DataStreamResponse> {
  const response = new DataStreamResponse({
    contentType: "text/event-stream",
    includeTimestamps: true
  });

  // Do not call response.finish() after pipeAsyncIterableToDataStream,
  // because the pipe already finishes and closes the stream automatically.
  await pipeAsyncIterableToDataStream(generateData(), response, {
    textId: "stream-1"
  });

  return response;
}
```

## Handling stream aborts

The example builds the middleware with `createAbortSignalMiddleware` and prints its `name` only. It does not register the middleware, so no timeout runs here. The middleware does not set an `authenticates` property, so the example does not read one.

The example builds a `StreamAbortedError` by hand to show its properties. The SDK did not raise it here.

```typescript
import { createAbortSignalMiddleware } from "@juspay/neurolink/server";
import { StreamAbortedError } from "@juspay/neurolink";

const middleware = createAbortSignalMiddleware({
  timeout: 5000
});

console.log("Middleware name:", middleware.name);

const error = new StreamAbortedError("Client disconnected manually", "req-789");

console.log("Error name:", error.name);
console.log("Error message:", error.message);
console.log("Error request ID:", error.requestId);
console.log("Error HTTP status:", error.getHttpStatus());
console.log("Error JSON:", JSON.stringify(error.toJSON()));
```

```text
Middleware name: abort-signal
Error name: StreamAbortedError
Error message: Stream aborted: Client disconnected manually
Error request ID: req-789
Error HTTP status: 499
Error JSON: {"error":{"code":"SERVER_ADAPTER_STREAM_ABORTED","message":"Stream aborted: Client disconnected manually","category":"STREAMING","requestId":"req-789","details":{"reason":"Client disconnected manually"}}}
```

The output shows the middleware `name` is `"abort-signal"`. The `StreamAbortedError` exposes the error `name` as `"StreamAbortedError"`, the `message` as `"Stream aborted: Client disconnected manually"`, and the `requestId` as `"req-789"`. The `getHttpStatus()` method returns `499`. The `toJSON()` representation includes a `code` of `"SERVER_ADAPTER_STREAM_ABORTED"` and a `category` of `"STREAMING"`.

## API summary

- `createReportGenerator`: Instantiates a generator to format evaluation data.
- `Reports`: Provides functions to output report data in various formats.
- `AggregatedScores`: Structures a collection of individual evaluation results.
- `ScoreResult`: Structures the details of a single evaluation metric.
- `BaseDataStreamWriter`: Provides a foundation class to implement custom stream writers.
- `createDataStreamWriter`: Instantiates a writer to emit structured stream chunks.
- `pipeAsyncIterableToDataStream`: Forwards chunks from an asynchronous iterable to a stream response.
- `DataStreamResponse`: Manages the HTTP response for a data stream.
- `createAbortSignalMiddleware`: Builds the abort-signal middleware.
- `StreamAbortedError`: Represents a stream disconnection failure.

---

**Related posts:**

- [Advanced HITL patterns: audit logs, statistics, and custom rule engines with HITLManager](/posts/advanced-hitl-patterns-audit-logs-statistics-and-custom-rule-engines-with-hitlma/)
- [Building a custom sub-agent](/posts/building-a-custom-sub-agent/)
- [Building custom skills for NeuroLink](/posts/building-custom-skills-for-neurolink/)
