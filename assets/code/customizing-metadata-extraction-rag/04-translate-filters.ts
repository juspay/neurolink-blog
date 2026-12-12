// run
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
