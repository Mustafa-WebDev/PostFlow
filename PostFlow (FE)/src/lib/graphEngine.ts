import type { NodeData, EdgeData, AdjacencyList, ExecutionLevels } from "../types/types";

/**
 * Turns the flat node/edge lists into an adjacency-list representation,
 * with each node annotated with its priority and its incoming/outgoing
 * neighbour ids. O(N + E) time, O(N + E) space.
 */
export function buildAdjacencyList(nodes: NodeData[], edges: EdgeData[]): AdjacencyList {
  const adjacency: AdjacencyList = {};
  for (const n of nodes) {
    adjacency[n.id] = { label: n.label, priority: n.priority, incoming: [], outgoing: [] };
  }
  for (const e of edges) {
    adjacency[e.source]?.outgoing.push(e.target);
    adjacency[e.target]?.incoming.push(e.source);
  }
  return adjacency;
}

/**
 * Kahn's algorithm, grouped into "levels": every node in a level has no
 * dependency on any other node in that same level, so they can be executed
 * in parallel. Levels themselves must run in order (level N depends on
 * level N-1 having finished). Ties within a level are broken by insertion
 * priority (lower priority = added earlier = runs first).
 *
 * O(N + E) time. Falls back gracefully (dumps remaining nodes as one level)
 * if a cycle is somehow present, so the UI never hangs — cycles are also
 * pre-emptively blocked at edge-creation time via `isReachable`.
 */
export function computeExecutionLevels(nodes: NodeData[], edges: EdgeData[]): ExecutionLevels {
  const inDegree: Record<string, number> = {};
  const outgoing: Record<string, string[]> = {};
  for (const n of nodes) {
    inDegree[n.id] = 0;
    outgoing[n.id] = [];
  }
  for (const e of edges) {
    inDegree[e.target] = (inDegree[e.target] ?? 0) + 1;
    outgoing[e.source]?.push(e.target);
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const remaining = new Set(nodes.map((n) => n.id));
  const levels: ExecutionLevels = [];

  while (remaining.size > 0) {
    const ready = [...remaining].filter((id) => inDegree[id] === 0);
    if (ready.length === 0) {
      levels.push([...remaining]); // cycle guard — should be unreachable in normal use
      break;
    }
    ready.sort((a, b) => (byId.get(a)?.priority ?? 0) - (byId.get(b)?.priority ?? 0));
    levels.push(ready);
    for (const id of ready) {
      remaining.delete(id);
      for (const t of outgoing[id] ?? []) inDegree[t] -= 1;
    }
  }
  return levels;
}

/**
 * DFS from `from`, following outgoing edges — is `to` reachable?
 * Used to reject a proposed edge `from -> to`'s *reverse check*: before
 * adding `source -> target`, call `isReachable(target, source, edges)`;
 * if true, the new edge would close a cycle. O(N + E).
 */
export function isReachable(from: string, to: string, edges: EdgeData[]): boolean {
  const adj: Record<string, string[]> = {};
  for (const e of edges) (adj[e.source] ??= []).push(e.target);

  const stack = [from];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === to) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const next of adj[cur] ?? []) stack.push(next);
  }
  return false;
}
