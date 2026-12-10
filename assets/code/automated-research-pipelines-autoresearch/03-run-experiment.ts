import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

const config = resolveConfig({
  repoPath: "/tmp/repo",
  mutablePaths: ["src"],
  runCommand: "./run.sh",
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)"
  }
});

const runner = new ExperimentRunner(config);
const summary = await runner.run();

if (summary.timedOut) {
  console.log("Experiment timed out");
} else if (summary.crashed) {
  console.log("Experiment crashed");
} else {
  console.log("Metric:", summary.metric);
  console.log("Memory:", summary.memoryValue);
  console.log("Training seconds:", summary.trainingSeconds);
  console.log("Raw tail:", JSON.stringify(summary.rawTail));
}
