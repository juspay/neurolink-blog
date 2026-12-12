// run
import { PromptCompiler, getPhaseToolPolicy } from "@juspay/neurolink/autoresearch";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "neurolink-prompt-"));

const compiler = new PromptCompiler({
  repoPath: tempDir,
  programPath: path.join(tempDir, "program.md"),
  mutablePaths: ["src/index.ts"],
  immutablePaths: [],
  resultsPath: path.join(tempDir, "results.tsv"),
  statePath: path.join(tempDir, "state.json"),
  runCommand: "npm test",
  logPath: path.join(tempDir, "research.log"),
  metric: {
    name: "accuracy",
    direction: "higher",
    pattern: "Accuracy: (\\d+)%"
  },
  memoryMetric: undefined,
  timeoutMs: 60000,
  branchPrefix: "experiment-",
  provider: "openai",
  model: "gpt-4",
  maxExperiments: 10,
  thinkingLevel: "medium"
});

fs.writeFileSync(path.join(tempDir, "program.md"), "# System Prompt\nBe a good AI.");

try {
  const systemPrompt = await compiler.buildSystemPrompt();
  console.log("System prompt start:", systemPrompt.substring(0, 10));
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.log("buildSystemPrompt error:", msg.split(tempDir).join("/mock/repo"));
}

const policy = getPhaseToolPolicy("propose");
console.log("Phase propose forced tool:", policy.forcedTool ?? "none");

fs.rmSync(tempDir, { recursive: true, force: true });
