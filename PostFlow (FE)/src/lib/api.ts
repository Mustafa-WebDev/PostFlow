import type { WorkflowItem, CreateWorkflowDTO, UpdateWorkflowDTO } from "../types/workflow";
import type { User, AuthResponse, LoginCredentials, RegisterCredentials } from "../types/auth";
import { getToken } from "./authStorage";

const API_BASE = "/api/workflows";
const AUTH_BASE = "/api/auth";

function getAuthHeaders(): Record<string, string> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

// Health check
export async function checkHealth(): Promise<{ status: string; dbConnected: boolean }> {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("Health check failed");
    return await res.json();
  } catch {
    return { status: "offline", dbConnected: false };
  }
}

// Auth API Calls
export async function registerUser(credentials: RegisterCredentials): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Registration failed");
  }
  return data;
}

export async function loginUser(credentials: LoginCredentials): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Login failed");
  }
  return data;
}

export async function getMe(): Promise<{ user: User }> {
  const res = await fetch(`${AUTH_BASE}/me`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch profile");
  }
  return data;
}

// Workflows API Calls (Protected)
export async function fetchWorkflows(): Promise<WorkflowItem[]> {
  const res = await fetch(API_BASE, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}: Failed to fetch workflows`);
  }
  return await res.json();
}

export async function fetchWorkflowById(id: string): Promise<WorkflowItem> {
  const res = await fetch(`${API_BASE}/${id}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}: Failed to fetch workflow`);
  }
  return await res.json();
}

export async function createWorkflow(data: CreateWorkflowDTO): Promise<WorkflowItem> {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}: Failed to create workflow`);
  }
  return await res.json();
}

export async function updateWorkflow(id: string, data: UpdateWorkflowDTO): Promise<WorkflowItem> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}: Failed to update workflow`);
  }
  return await res.json();
}

export async function deleteWorkflow(id: string): Promise<{ message: string; id: string }> {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Error ${res.status}: Failed to delete workflow`);
  }
  return await res.json();
}
