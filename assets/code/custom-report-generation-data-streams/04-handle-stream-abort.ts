// run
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
