import type { LucideIcon } from "lucide-react";

/** One entry in the left palette — defines a *kind* of input node. */
export interface NodeTypeDef {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  hint: string;
  placeholder: string;
}

/** A node instance placed on the canvas. `value` is the user-entered input. */
export interface NodeData {
  id: string;
  typeId: string;
  label: string;
  x: number;
  y: number;
  priority: number; // 1 = added first. Reordered automatically as nodes are added/removed.
  value: string;
  fileName?: string;
}

/** A directed connection: source's output feeds target's input. */
export interface EdgeData {
  id: string;
  source: string; // NodeData['id']
  target: string; // NodeData['id']
}

/** Per-node view of the graph, keyed by node id. */
export interface AdjacencyEntry {
  label: string;
  priority: number;
  incoming: string[];
  outgoing: string[];
}
export type AdjacencyList = Record<string, AdjacencyEntry>;

/** Groups of node ids that have no dependency on each other -> safe to run in parallel. */
export type ExecutionLevels = string[][];

/** Result of executing a single node. */
export interface ExecutionResult {
  nodeId: string;
  label: string;
  typeId: string;
  priority: number;
  value: string;
  resolvedInput: string; // concatenated output of parent nodes, if any
  output: string;
}

/** Final outcome of running the whole workflow. */
export interface ExecutionRunResult {
  results: ExecutionResult[];
  finalPrompt: string;
}

export type NodeStartCallback = (id: string) => void;
export type NodeDoneCallback = (result: ExecutionResult) => void;
