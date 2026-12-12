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
