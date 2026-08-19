import type {
  NodeData,
  EdgeData,
  ExecutionLevels,
  ExecutionResult,
  ExecutionRunResult,
  NodeStartCallback,
  NodeDoneCallback,
} from "../types/types";

import { TYPE_BY_ID } from "./nodeTypes";

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function runExecutionPlan(
  nodes: NodeData[],
  edges: EdgeData[],
  levels: ExecutionLevels,
  onNodeStart?: NodeStartCallback,
  onNodeDone?: NodeDoneCallback
): Promise<ExecutionRunResult> {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const outputs = new Map<string, string>();

  const results: ExecutionResult[] = [];

  console.log(
    "%c[EXEC] Workflow Started",
    "color:#5EEAD4;font-weight:bold"
  );

  for (let level = 0; level < levels.length; level++) {
    const ids = levels[level];

    ids.forEach((id) => onNodeStart?.(id));

    await Promise.all(
      ids.map(async (id) => {
        const result = await executeNode(id);

        outputs.set(id, result.output);

        results.push(result);

        onNodeDone?.(result);
      })
    );
  }

  const finalPrompt = results
    .sort((a, b) => a.priority - b.priority)
    .map((r) => r.output)
    .join("\n");

  console.log(finalPrompt);

  return {
    results,
    finalPrompt,
  };

  async function executeNode(id: string): Promise<ExecutionResult> {
    const node = nodeById.get(id)!;

    const type = TYPE_BY_ID[node.typeId];

    const parentIds = edges
      .filter((e) => e.target === id)
      .map((e) => e.source);

    const resolvedInput = parentIds
      .map((id) => outputs.get(id))
      .filter(Boolean)
      .join(" | ");

    await delay(300);

    const value = node.value.trim() || "(empty)";

    let outputValue = value;
    if (node.typeId === "image" && value.startsWith("data:image/")) {
      const name = node.fileName ? ` (${node.fileName})` : "";
      outputValue = `[User Uploaded Reference Image${name}]`;
    }

    const output = `${type.label}: ${outputValue}`;

    return {
      nodeId: id,
      label: node.label,
      typeId: node.typeId,
      priority: node.priority,
      value,
      resolvedInput,
      output,
    };
  }
}