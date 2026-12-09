import { ExperimentRunner, resolveConfig } from "@juspay/neurolink/autoresearch";

export async function runExperiment(): Promise<void> {
  const config = resolveConfig({
    repoPath: "/path/to/repo",
    mutablePaths: ["src/"],
    runCommand: "npm run benchmark",
    metric: {
      name: "throughput",
      direction: "higher",
      pattern: "Throughput: ([0-9.]+) ops/sec"
    }
  });

  const runner = new ExperimentRunner(config);
  
  const summary = await runner.run();
  
  if (summary.crashed) {
    console.log("Experiment crashed");
  } else if (summary.timedOut) {
    console.log("Experiment timed out");
  } else {
    console.log("Metric value:", summary.metric);
    console.log("Memory value:", summary.memoryValue);
  }
}
