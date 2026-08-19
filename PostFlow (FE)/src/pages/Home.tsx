import React, { useEffect, useState, useMemo } from "react";
import {
  GitBranch,
  Plus,
  Trash2,
  Play,
  Database,
  Search,
  RefreshCw,
  Clock,
  Layers,
  Sparkles,
  AlertTriangle,
  XCircle,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import type { WorkflowItem } from "../types/workflow";
import type { User } from "../types/auth";
import { fetchWorkflows, deleteWorkflow, checkHealth } from "../lib/api";
import { ThemeToggle } from "../components/ThemeToggle";
import "./Home.css";

interface HomeProps {
  user: User | null;
  onLogout: () => void;
  onSelectWorkflow: (workflow: WorkflowItem) => void;
  onCreateNewWorkflow: () => void;
}

export function Home({ user, onLogout, onSelectWorkflow, onCreateNewWorkflow }: HomeProps) {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; checked: boolean }>({
    connected: false,
    checked: false,
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    // Check DB health
    const health = await checkHealth();
    setDbStatus({ connected: health.dbConnected, checked: true });

    try {
      const list = await fetchWorkflows();
      setWorkflows(list);
    } catch (err: any) {
      setError(err.message || "Could not connect to MongoDB server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setDeletingId(id);
      await deleteWorkflow(id);
      setWorkflows((prev) => prev.filter((w) => (w.id || w._id) !== id));
      setConfirmDeleteId(null);
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredWorkflows = useMemo(() => {
    if (!searchQuery.trim()) return workflows;
    const q = searchQuery.toLowerCase();
    return workflows.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.description && w.description.toLowerCase().includes(q))
    );
  }, [workflows, searchQuery]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Recently";
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? "Recently"
      : d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  return (
    <div className="home-container">
      {/* Top Banner Navigation */}
      <header className="home-header">
        <div className="home-brand">
          <div className="home-brand-mark">
            <GitBranch size={20} color="#ffffff" />
          </div>
          <div>
            <h1>Post Flow</h1>
            <span className="home-brand-sub">Visual Social Content & Campaign Automation</span>
          </div>
        </div>

        <div className="home-header-right">
          <ThemeToggle />
          <div className="home-db-status">
            <Database size={14} className={dbStatus.connected ? "db-icon connected" : "db-icon disconnected"} />
            <span className="db-text">
              MongoDB:{" "}
              {!dbStatus.checked ? (
                <span className="status-badge checking">Checking…</span>
              ) : dbStatus.connected ? (
                <span className="status-badge connected">Connected</span>
              ) : (
                <span className="status-badge disconnected">Disconnected</span>
              )}
            </span>
            <button className="icon-refresh-btn" onClick={loadData} title="Refresh Workflows">
              <RefreshCw size={14} className={loading ? "spin" : ""} />
            </button>
          </div>

          {user && (
            <div className="user-profile-badge">
              <div className="user-avatar">
                <UserIcon size={14} />
              </div>
              <div className="user-info">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
              <button className="logout-btn" onClick={onLogout} title="Log Out">
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="home-content">
        {/* Hero Section */}
        <section className="home-hero">
          <div className="hero-text">
            <h2>
              Orchestrate & Automate Your <span className="highlight-text">Social Content Engines</span>
            </h2>
            <p>
              Post Flow empowers creators and growth teams to visually assemble, optimize, and generate AI-driven campaign workflows in real-time.
            </p>
          </div>

          <div className="hero-actions">
            <button className="create-workflow-btn" onClick={onCreateNewWorkflow}>
              <Plus size={18} />
              <span>Add Workflow</span>
            </button>
          </div>
        </section>

        {/* Workflows Menu Section */}
        <section className="workflows-section">
          <div className="section-header">
            <div className="section-title">
              <Layers size={18} color="var(--signal)" />
              <h3>Workflows Menu</h3>
              <span className="count-badge">{workflows.length} Saved</span>
            </div>

            <div className="search-bar">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Search workflows by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="clear-search-btn" onClick={() => setSearchQuery("")}>
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Database offline warning */}
          {!dbStatus.connected && dbStatus.checked && (
            <div className="db-alert-warning">
              <AlertTriangle size={16} />
              <div>
                <strong>MongoDB server is not connected or backend is offline.</strong>
                <p>Ensure the server is running (`npm run server`) and MongoDB is active.</p>
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="loading-state">
              <RefreshCw size={24} className="spin signal-color" />
              <p>Loading your workflows from MongoDB...</p>
            </div>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="error-state">
              <XCircle size={28} color="var(--warn)" />
              <p>{error}</p>
              <button className="retry-btn" onClick={loadData}>
                Try Again
              </button>
            </div>
          )}

          {/* Workflows Grid / Empty state */}
          {!loading && !error && (
            <>
              {filteredWorkflows.length === 0 ? (
                <div className="empty-workflows">
                  <div className="empty-icon-wrap">
                    <Sparkles size={32} color="var(--signal)" />
                  </div>
                  <h4>{searchQuery ? "No matching workflows found" : "No workflows created yet"}</h4>
                  <p>
                    {searchQuery
                      ? "Try searching for a different name or clear your search query."
                      : "Click 'Add Workflow' above to create your first visual DAG workflow and save it to your MongoDB account."}
                  </p>
                  {!searchQuery && (
                    <button className="create-workflow-btn secondary" onClick={onCreateNewWorkflow}>
                      <Plus size={16} />
                      <span>Create First Workflow</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="workflows-grid">
                  {filteredWorkflows.map((workflow) => {
                    const id = workflow.id || workflow._id || "";
                    const nodeCount = workflow.nodes?.length || 0;
                    const edgeCount = workflow.edges?.length || 0;
                    const isDeleting = deletingId === id;
                    const isConfirmingDelete = confirmDeleteId === id;

                    return (
                      <div
                        key={id}
                        className={`workflow-card ${isDeleting ? "deleting" : ""}`}
                        onClick={() => onSelectWorkflow(workflow)}
                      >
                        <div className="card-top">
                          <div className="card-title-area">
                            <div className="card-badge-icon">
                              <GitBranch size={16} color="var(--signal)" />
                            </div>
                            <h4 className="card-title">{workflow.name || "Untitled Workflow"}</h4>
                          </div>

                          {/* Delete Workflow Button with Confirm Popover */}
                          <div className="card-actions" onClick={(e) => e.stopPropagation()}>
                            {isConfirmingDelete ? (
                              <div className="delete-confirm-box">
                                <span>Delete from DB?</span>
                                <button
                                  className="confirm-yes-btn"
                                  onClick={(e) => handleDelete(e, id)}
                                  disabled={isDeleting}
                                >
                                  {isDeleting ? "Deleting…" : "Yes, Delete"}
                                </button>
                                <button
                                  className="confirm-no-btn"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                className="delete-btn"
                                title="Delete Workflow from MongoDB"
                                onClick={() => setConfirmDeleteId(id)}
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </div>

                        {workflow.description && (
                          <p className="card-desc">{workflow.description}</p>
                        )}

                        <div className="card-meta">
                          <span className="meta-chip">
                            <strong>{nodeCount}</strong> Nodes
                          </span>
                          <span className="meta-chip">
                            <strong>{edgeCount}</strong> Connections
                          </span>
                        </div>

                        <div className="card-footer">
                          <span className="updated-at">
                            <Clock size={12} />
                            {formatDate(workflow.updatedAt)}
                          </span>

                          <button
                            className="open-workflow-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectWorkflow(workflow);
                            }}
                          >
                            <span>Open</span>
                            <Play size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
