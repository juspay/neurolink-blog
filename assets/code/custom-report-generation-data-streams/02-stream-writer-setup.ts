// run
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
