---
layout: post
title: 'Customizing Metadata Extraction in RAG Pipelines'
date: '2026-12-11 10:00:00 +0530'
categories:
  - Tutorial
tags:
  - neurolink
  - rag
  - metadata
author: neurolink
description: >-
  Enhance document retrieval accuracy by building and registering custom metadata extractors using MetadataExtractorRegistry.
image:
  path: /assets/img/posts/customizing-metadata-extraction-rag/hero.png
  alt: "Hero image for Customizing Metadata Extraction in RAG Pipelines"
toc: true
pin: false
---

Enhance document retrieval accuracy by building and registering custom metadata extractors. You use `createMetadataExtractor` and `getExtractorDefaultConfig` to instantiate extractors, and `MetadataExtractorRegistry` alongside `getAvailableExtractors` to manage them. The `extractKeySentences` function isolates specific text, while `MetadataExtractionError` represents extraction failures. The `translateMetadataFilter` and `translatePineconeFilter` functions prepare your filters for vector databases.

## Creating an extractor

Before creating an extractor, you can inspect the default configuration for a specific type. The `getExtractorDefaultConfig` function takes a type alias string and returns a `Partial<MetadataExtractorConfig>` or `undefined`. The `MetadataExtractorConfig` type includes these fields:

- `type`: identifies the extractor type.
- `provider`: the language model provider.
- `modelName`: the model name for LLM-based extraction.
- `promptTemplate`: a custom prompt template.
- `maxTokens`: the maximum tokens for the LLM response.
- `temperature`: the temperature for LLM generation.

In the example, looking up the `"custom"` type returns `undefined`, which the output shows.

The `createMetadataExtractor` function instantiates the extractor. It takes the type alias `"custom"` and an optional `MetadataExtractorConfig` object, returning a `Promise<MetadataExtractor>`. The configuration object specifies the `type` as `"custom"`. The `MetadataExtractorType` string can be one of these values:

- `"custom"`
- `"llm"`
- `"title"`
- `"summary"`
- `"keywords"`
- `"questions"`
- `"composite"`

 The `MetadataExtractor` type defines a `type` property and an `extract` method. The `type` property is an extractor type identifier. The `extract` method extracts metadata from chunks. It takes an array of `Chunk` objects and an optional `ExtractParams` object, returning a promise that resolves to an array of `ExtractionResult` objects. The output shows the resulting extractor object has its `type` property set to `"custom"`.

```typescript
import { createMetadataExtractor, getExtractorDefaultConfig } from "@juspay/neurolink/rag";

const config = getExtractorDefaultConfig("custom");
console.log("Default config for custom:", JSON.stringify(config));

const extractor = await createMetadataExtractor("custom", { type: "custom" });
console.log("Created extractor type:", extractor.type);
```

```text
Default config for custom: undefined
Created extractor type: custom
```

## Registering an extractor

To make a custom extractor available to the pipeline, you register it with the `MetadataExtractorRegistry`. You access the registry using the `getInstance()` method. The `MetadataExtractorRegistry` class provides these methods to manage extractors:

- `registerExtractor`: registers an extractor with aliases.
- `resolveType`: resolves a type from an alias.
- `getExtractor`: gets an extractor by type or alias.
- `getAvailableExtractors`: gets a list of available extractor types.
- `getExtractorMetadata`: gets metadata for a specific extractor.
- `getAliasesForType`: gets all aliases for a type.
- `getAllAliases`: gets all registered aliases.
- `hasExtractor`: checks if a type or alias exists.
- `getExtractorsByUseCase`: gets extractors by use case.
- `getExtractorsByExtractionType`: gets extractors that can produce a specific extraction type.
- `getDefaultConfig`: gets the default configuration for an extractor.
- `clear`: clears the registry and also clears aliases.
- `getInstance`: gets the singleton instance.
- `resetInstance`: resets the singleton for testing.

When calling `registry.register("chunk-size", ...)`, you provide a key and a factory function that returns a `Promise<MetadataExtractor>`. Register the custom extractor under the distinct key `"chunk-size"`. If you register it under the built-in key `"custom"`, the first call to `registry.get()` loads the built-in extractors and replaces anything registered under the built-in key `"custom"`.

The factory function returns an object whose own `type` stays `"custom"`; only the registry key is different. The `extract` method processes an array of `Chunk` objects and returns an array of `ExtractionResult` objects. A `Chunk` contains these fields:

- `id`: a unique identifier for the chunk.
- `text`: the text content of the chunk.
- `metadata`: metadata associated with the chunk.
- `embedding`: an optional array of numbers, an embedding vector populated after embedding.

The `extract` method can also take an optional `ExtractParams` object. The `ExtractParams` type includes these fields:

- `title`: extracts the document title.
- `summary`: extracts the document summary.
- `keywords`: extracts keywords.
- `questions`: generates Q&A pairs.
- `custom`: handles custom schema extraction.

The first four take a boolean or a configuration object.

An `ExtractionResult` can hold these fields:

- `title`: the extracted title, a string.
- `summary`: the extracted summary, a string.
- `keywords`: an array of strings.
- `questions`: an array of objects, each with a `question` string and an optional `answer` string.
- `custom`: a record that holds the custom schema extraction result.

 The example calculates the length of the chunk text and stores it under the `custom` key.

After retrieving the extractor with `registry.get("chunk-size")`, the example calls `extract` with a single chunk. The chunk has its `id` set to `"c1"` and its `text` set to `"Hello world!"`. The `metadata` object contains a `documentId` of `"doc1"` and a `chunkIndex` of `0`. The output shows the result is `[{"custom":{"size":12}}]`, which is the custom extractor's own output.

Calling `getAvailableExtractors()` returns an array of `MetadataExtractorType` strings. The output shows `"chunk-size"` is now in the list, alongside built-in extractors like `"llm"`, `"full"`, `"comprehensive"`, `"all"`, `"title"`, `"header"`, `"heading"`, `"summary"`, `"summarize"`, `"abstract"`, `"keywords"`, `"tags"`, `"terms"`, `"keyphrase"`, `"questions"`, `"qa"`, `"faq"`, `"questions-answers"`, `"custom"`, `"schema"`, `"structured"`, `"entity"`, `"composite"`, `"multi"`, `"combined"`, and `"batch"`.

```typescript
import { MetadataExtractorRegistry, getAvailableExtractors } from "@juspay/neurolink/rag";
import type { MetadataExtractor } from "@juspay/neurolink/rag";

const registry = MetadataExtractorRegistry.getInstance();

registry.register("chunk-size", async (): Promise<MetadataExtractor> => {
  return {
    type: "custom",
    extract: async (chunks) => {
      return chunks.map(chunk => ({
        custom: { size: chunk.text.length }
      }));
    }
  };
});

const extractor = await registry.get("chunk-size");
if (extractor) {
  const result = await extractor.extract([{
    id: "c1",
    text: "Hello world!",
    metadata: {
      documentId: "doc1",
      chunkIndex: 0
    }
  }]);
  console.log("Extraction result:", JSON.stringify(result));
}

console.log("Available extractors:", JSON.stringify(getAvailableExtractors()));
```

```text
Extraction result: [{"custom":{"size":12}}]
Available extractors: ["chunk-size","llm","full","comprehensive","all","title","header","heading","summary","summarize","abstract","keywords","tags","terms","keyphrase","questions","qa","faq","questions-answers","custom","schema","structured","entity","composite","multi","combined","batch"]
```

## Extracting key sentences and inspecting errors

The `extractKeySentences` function extracts a specific number of sentences from a larger body of text. It takes a text string and an optional count. The example passes the text `"This is the first sentence. This is the second sentence. And a third one."` and a count of `2`. The output shows the function returns an array containing `"This is the second sentence"` and `"This is the first sentence"`.

When metadata extraction fails, the `MetadataExtractionError` class represents the failure. This error is constructed in `rag/metadata/MetadataExtractorFactory.js` and `rag/metadata/MetadataExtractorRegistry.js`. The `MetadataExtractionError` class inherits fields like `code`, `feature`, `retryable`, `details`, and `cause` from its base class. It also includes the standard error properties `name`, `message`, and `stack`. The example builds a `MetadataExtractionError` by hand and prints its fields. It does not catch an error from an extraction call, so it shows the error object but not how to handle one.

The error constructor takes a `message` string and an options object. The options can include:

- `code`: a string.
- `retryable`: a boolean.
- `details`: a record.
- `cause`: an error.
- `extractorType`: a string.
- `chunkId`: a string.

The output shows these values:

- `message` is `"Failed to extract metadata"`.
- `retryable` is `true`.
- `details` is `{"extractedCount":2,"extractorType":"custom","chunkId":"chunk-42"}`. The example set only `extractedCount` in `details`, and the printed object also lists `extractorType` and `chunkId`.
- `extractorType` is `"custom"`.
- `chunkId` is `"chunk-42"`.

```typescript
import { extractKeySentences, MetadataExtractionError } from "@juspay/neurolink/rag";

const text = "This is the first sentence. This is the second sentence. And a third one.";
const sentences = extractKeySentences(text, 2);
console.log("Key sentences:", JSON.stringify(sentences));

const error = new MetadataExtractionError("Failed to extract metadata", {
  retryable: true,
  details: { extractedCount: sentences.length },
  extractorType: "custom",
  chunkId: "chunk-42"
});

console.log("Error message:", error.message);
console.log("Error retryable:", error.retryable);
console.log("Error details:", JSON.stringify(error.details));
console.log("Error extractorType:", error.extractorType);
console.log("Error chunkId:", error.chunkId);
```

```text
Key sentences: ["This is the second sentence","This is the first sentence"]
Error message: Failed to extract metadata
Error retryable: true
Error details: {"extractedCount":2,"extractorType":"custom","chunkId":"chunk-42"}
Error extractorType: custom
Error chunkId: chunk-42
```

## Translating metadata filters

To filter retrieved documents based on metadata, you define a `MetadataFilter`. The `MetadataFilter` type includes an index signature `[field: string]: unknown` and supports these operators:

- `$eq`, `$ne`: take an unknown value.
- `$gt`, `$gte`, `$lt`, `$lte`: take a number or `undefined`.
- `$in`, `$nin`: take an array of unknown values or `undefined`.
- `$and`, `$or`, `$nor`: take an array of `MetadataFilter` objects or `undefined`.
- `$not`: takes a single `MetadataFilter` or `undefined`.
- `$exists`: takes a boolean or `undefined`.
- `$contains`, `$regex`: take a string or `undefined`.
- `$size`: takes a number or `undefined`.

The example constructs a filter using the `$and` array to combine multiple conditions. It checks that the `category` field matches `"tutorial"` using `$eq`, and that the `views` field is greater than or equal to `100` using `$gte`.

Vector databases require specific filter formats. The `translateMetadataFilter` function takes the `MetadataFilter` and returns a `ChromaWhere` object for Chroma databases. The `ChromaWhere` type includes an index signature `[key: string]: unknown`. The `translatePineconeFilter` function takes the same `MetadataFilter` and returns a `Record<string, unknown>` for Pinecone databases. The output shows that both translation functions produce the exact same JSON structure for this specific filter, which is `{"$and":[{"category":{"$eq":"tutorial"}},{"views":{"$gte":100}}]}`.

```typescript
import { translateMetadataFilter, translatePineconeFilter } from "@juspay/neurolink/rag";
import type { MetadataFilter } from "@juspay/neurolink/rag";

const filter: MetadataFilter = {
  $and: [
    { category: { $eq: "tutorial" } },
    { views: { $gte: 100 } }
  ]
};

const chromaWhere = translateMetadataFilter(filter);
console.log("Chroma filter:", JSON.stringify(chromaWhere));

const pineconeFilter = translatePineconeFilter(filter);
console.log("Pinecone filter:", JSON.stringify(pineconeFilter));
```

```text
Chroma filter: {"$and":[{"category":{"$eq":"tutorial"}},{"views":{"$gte":100}}]}
Pinecone filter: {"$and":[{"category":{"$eq":"tutorial"}},{"views":{"$gte":100}}]}
```

## API Summary

- `createMetadataExtractor`: instantiate an extractor with a configuration, returning a promise that resolves to a `MetadataExtractor` object with an `extract` method.
- `getExtractorDefaultConfig`: retrieve the default configuration for an extractor type, returning a partial `MetadataExtractorConfig` object or `undefined`.
- `MetadataExtractorRegistry`: manage and register metadata extractors using a singleton instance, providing methods like `register`, `get`, `resolveType`, and `hasExtractor`.
- `getAvailableExtractors`: list all registered extractor types available in the registry, returning an array of `MetadataExtractorType` strings.
- `extractKeySentences`: extract a specific number of sentences from text, returning an array of strings.
- `MetadataExtractionError`: represent failures during metadata extraction, holding details like the `chunkId` string and `extractorType` string.
- `translateMetadataFilter`: convert a `MetadataFilter` to a `ChromaWhere` object for Chroma databases.
- `translatePineconeFilter`: convert a `MetadataFilter` to a Pinecone-compatible format, returning a `Record<string, unknown>` object.

---

**Related posts:**

- [Building Custom Report Generators with Data Streams in NeuroLink](/posts/custom-report-generation-data-streams/)
- [Building Automated Research Pipelines with the Autoresearch Module](/posts/automated-research-pipelines-autoresearch/)
- [5 Reranking Strategies for Production RAG Pipelines](/posts/rag-reranking-strategies/)
