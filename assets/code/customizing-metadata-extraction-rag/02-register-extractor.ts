// run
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
