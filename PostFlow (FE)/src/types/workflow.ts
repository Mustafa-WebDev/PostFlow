import type { NodeData, EdgeData } from "./types";

export interface WorkflowItem {
  id?: string;
  _id?: string;
  name: string;
  description?: string;
  nodes: NodeData[];
  edges: EdgeData[];
  lastOutput?: {
    finalPrompt?: string;
    enhancedPrompt?: string;
    generatedImageUrl?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export type CreateWorkflowDTO = Omit<WorkflowItem, "id" | "_id" | "createdAt" | "updatedAt">;
export type UpdateWorkflowDTO = Partial<CreateWorkflowDTO>;
