import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

const config = resolveConfig({
  repoPath: "/tmp/repo",
  mutablePaths: ["src/"],
  runCommand: "npm test",
  metric: {
    name: "score",
    direction: "higher",
    pattern: "Score: (\\d+)"
  }
});

const runner = new ExperimentRunner(config);
const summary = await runner.run();

if (summary.timedOut) {
  console.log("Experiment timed out.");
} else if (summary.crashed) {
  console.log("Experiment crashed.");
} else {
  console.log("Metric:", summary.metric);
  console.log("Memory Value:", summary.memoryValue);
  console.log("Training Seconds:", summary.trainingSeconds);
  console.log("Raw Tail:", summary.rawTail);
}
