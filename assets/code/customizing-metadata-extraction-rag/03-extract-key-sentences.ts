// run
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
