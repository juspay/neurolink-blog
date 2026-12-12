// run
import { createMetadataExtractor, getExtractorDefaultConfig } from "@juspay/neurolink/rag";

const config = getExtractorDefaultConfig("custom");
console.log("Default config for custom:", JSON.stringify(config));

const extractor = await createMetadataExtractor("custom", { type: "custom" });
console.log("Created extractor type:", extractor.type);
