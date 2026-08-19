import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import {
  GitBranch,
  Play,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Save,
  Check,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move,
  Sparkles,
  Wand2,
  Download,
  AlertCircle,
  Copy,
} from "lucide-react";
import type { NodeData, EdgeData, ExecutionResult } from "../types/types";
import type { WorkflowItem } from "../types/workflow";
import { createWorkflow, updateWorkflow } from "../lib/api";
import { NODE_W, NODE_H } from "../lib/constants";
import { TYPE_BY_ID } from "../lib/nodeTypes";
import { buildAdjacencyList, computeExecutionLevels, isReachable } from "../lib/graphEngine";
import { runExecutionPlan } from "../lib/executionEngine";
import { enhancePrompt } from "../lib/promptEnhancer";
import { generateImageFromPrompt } from "../lib/imageGenerator";
import { uploadImageToCloudinary } from "../lib/imageUpload";
import { Palette } from "../components/Palette";
import { NodeCard } from "../components/NodeCard";
import { RightPanel } from "../components/RightPanel";
import { ThemeToggle } from "../components/ThemeToggle";
import "./Workflow.css";


let uidCounter = Date.now();
const nextId = (prefix: string) => `${prefix}_${(uidCounter += 1)}`;

interface DragState {
  nodeId: string;
  offsetX: number;
  offsetY: number;
}
interface PanState {
  x: number;
  y: number;
}
interface PanStart {
  screenX: number;
  screenY: number;
  panX: number;
  panY: number;
}
interface ConnectState {
  source: string;
}
interface ConnectPreview {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface WorkflowPageProps {
  workflow?: WorkflowItem | null;
  onBackToHome?: () => void;
  onWorkflowSaved?: (workflow: WorkflowItem) => void;
}

export default function PostDagEditor({
  workflow = null,
  onBackToHome,
  onWorkflowSaved,
}: WorkflowPageProps) {
  const [workflowId, setWorkflowId] = useState<string | null>(
    workflow ? workflow.id || workflow._id || null : null
  );
  const [workflowName, setWorkflowName] = useState<string>(
    workflow ? workflow.name : "Untitled Workflow"
  );
  const [nodes, setNodes] = useState<NodeData[]>(workflow ? workflow.nodes || [] : []);
  const [edges, setEdges] = useState<EdgeData[]>(workflow ? workflow.edges || [] : []);

  const [rightOpen, setRightOpen] = useState(true);
  const [leftOpen, setLeftOpen] = useState(true);
  const [warning, setWarning] = useState("");
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  /* ── Canvas Pan & Zoom State ───────────────────────────── */
  const [pan, setPan] = useState<PanState>({ x: 40, y: 40 });
  const [zoom, setZoom] = useState<number>(1);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<PanStart | null>(null);

  /* ── Execution & AI Generation States ────────────────── */
  const [activeNodes, setActiveNodes] = useState<Set<string>>(new Set());
  const [doneNodes, setDoneNodes] = useState<Set<string>>(new Set());
  const [execLog, setExecLog] = useState<ExecutionResult[]>([]);
  const [finalPrompt, setFinalPrompt] = useState("");
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState("");
  const [imageGenerating, setImageGenerating] = useState(false);
  const [imageError, setImageError] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const connectRef = useRef<ConnectState | null>(null);
  const [connectPreview, setConnectPreview] = useState<ConnectPreview | null>(null);
  const priorityCounter = useRef(workflow?.nodes?.length || 0);

  // Sync state if workflow prop changes
  useEffect(() => {
    if (workflow) {
      setWorkflowId(workflow.id || workflow._id || null);
      setWorkflowName(workflow.name || "Untitled Workflow");
      setNodes(workflow.nodes || []);
      setEdges(workflow.edges || []);
      if (workflow.lastOutput) {
        setFinalPrompt(workflow.lastOutput.finalPrompt || "");
        setEnhancedPrompt(workflow.lastOutput.enhancedPrompt || "");
        setGeneratedImageUrl(workflow.lastOutput.generatedImageUrl || "");
      } else {
        setFinalPrompt("");
        setEnhancedPrompt("");
        setGeneratedImageUrl("");
      }
      priorityCounter.current = workflow.nodes?.length || 0;
    }
  }, [workflow]);

  // Graph execution topology memoization
  const adjacency = useMemo(() => buildAdjacencyList(nodes, edges), [nodes, edges]);
  const levels = useMemo(() => computeExecutionLevels(nodes, edges), [nodes, edges]);
  const nodeById = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);

  // Dynamic canvas bounds for pipeline nodes positioning
  const maxNodePos = useMemo(() => {
    if (nodes.length === 0) return { x: 500, y: 100 };
    let maxX = 0;
    let maxY = 0;
    nodes.forEach((n) => {
      if (n.x > maxX) maxX = n.x;
      if (n.y > maxY) maxY = n.y;
    });
    return { x: maxX + NODE_W + 120, y: Math.max(40, maxY - 40) };
  }, [nodes]);

  // Find the last executed node in topological order (or fallback to rightmost/last added)
  const lastExecutedNode = useMemo(() => {
    if (nodes.length === 0) return null;
    if (levels.length > 0) {
      const lastLevel = levels[levels.length - 1];
      if (lastLevel && lastLevel.length > 0) {
        const lastId = lastLevel[lastLevel.length - 1];
        return nodeById[lastId] || null;
      }
    }
    return [...nodes].sort((a, b) => (b.x !== a.x ? b.x - a.x : b.priority - a.priority))[0];
  }, [nodes, levels, nodeById]);

  const enhancerInputPos = useMemo(() => {
    if (lastExecutedNode) {
      return { x: lastExecutedNode.x + NODE_W, y: lastExecutedNode.y + NODE_H / 2 };
    }
    return { x: maxNodePos.x - 60, y: maxNodePos.y + NODE_H / 2 };
  }, [lastExecutedNode, maxNodePos]);

  // Real-time console logger for topology updates
  useEffect(() => {
    if (nodes.length === 0) return;
    console.log("%c[DAG] adjacency list updated", "color:#5EEAD4;font-weight:bold", adjacency);
    console.log(
      "%c[DAG] parallel execution plan (priority-ordered)",
      "color:#FBBF24;font-weight:bold",
      levels.map((lvl, i) => ({
        step: i + 1,
        parallelNodes: lvl.map((id) => ({ id, label: nodeById[id]?.label, priority: nodeById[id]?.priority })),
      }))
    );
  }, [adjacency, levels, nodes, nodeById]);

  /* ---------------------------- save workflow ---------------------------- */

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveMessage("");
      const payload = {
        name: workflowName.trim() || "Untitled Workflow",
        nodes,
        edges,
        lastOutput: {
          finalPrompt,
          enhancedPrompt,
          generatedImageUrl,
        },
      };

      let saved: WorkflowItem;
      console.log(
        "Payload size:",
        (JSON.stringify(payload).length / 1024 / 1024).toFixed(2),
        "MB"
      );

      console.log("Payload:", payload);
      if (workflowId) {
        saved = await updateWorkflow(workflowId, payload);
      } else {
        saved = await createWorkflow(payload);
        const newId = saved.id || saved._id || null;
        setWorkflowId(newId);
      }

      setSaveMessage("Saved to MongoDB!");
      if (onWorkflowSaved) {
        onWorkflowSaved(saved);
      }
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (err: any) {
      console.error("Save error:", err);
      setWarning(`Save failed: ${err.message}`);
      setTimeout(() => setWarning(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  /* ---------------------------- node lifecycle ---------------------------- */

  const addNode = useCallback((typeId: string) => {
    priorityCounter.current++;
    const priority = priorityCounter.current;

    setNodes((prev) => {
      const count = prev.length;
      const col = count % 3;
      const row = Math.floor(count / 3);

      const newNode: NodeData = {
        id: nextId("node"),
        typeId,
        label: TYPE_BY_ID[typeId]?.label || typeId,
        x: 60 + col * (NODE_W + 40),
        y: 40 + row * (NODE_H + 40),
        priority,
        value: "",
      };

      return [...prev, newNode];
    });
  }, []);

  const updateNodeValue = useCallback((id: string, value: string, fileName?: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, value, ...(fileName !== undefined && { fileName }) } : n))
    );
  }, []);

  const uploadNodeFile = useCallback(async (id: string, file: File) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, fileName: file.name } : n))
    );

    try {
      const uploadResult = await uploadImageToCloudinary(file);
      console.log("[Workflow] Cloudinary upload result for node", id, uploadResult);
      if (uploadResult.success && uploadResult.url) {
        setNodes((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, value: uploadResult.url, fileName: file.name } : n
          )
        );
      } else {
        console.error("Image upload failed", uploadResult.error);
        setWarning(`Upload failed: ${uploadResult.error || "unknown error"}`);
        setTimeout(() => setWarning(""), 4000);
      }
    } catch (err: any) {
      console.error("Image upload error", err);
      setWarning(`Upload failed: ${err?.message || "unable to upload image"}`);
      setTimeout(() => setWarning(""), 4000);
    }
  }, []);

  const deleteNode = useCallback((id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
  }, []);

  const deleteEdge = useCallback((id: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== id));
  }, []);

  /* ------------------------- Canvas Coordinate Math ------------------------ */

  const getCanvasPoint = (clientX: number, clientY: number) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  /* ------------------------- Canvas Pan & Mouse Handlers ------------------------ */

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // Middle click or clicking canvas background starts canvas panning
    if (e.button === 1 || e.target === canvasRef.current || (e.target as HTMLElement).classList.contains("canvas-transform")) {
      setIsPanning(true);
      panStartRef.current = {
        screenX: e.clientX,
        screenY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const onNodeMouseDown = (e: React.MouseEvent, node: NodeData) => {
    e.stopPropagation();
    const pt = getCanvasPoint(e.clientX, e.clientY);
    dragRef.current = { nodeId: node.id, offsetX: pt.x - node.x, offsetY: pt.y - node.y };
  };

  const onOutputPortMouseDown = (e: React.MouseEvent, node: NodeData) => {
    e.stopPropagation();
    const pt = getCanvasPoint(e.clientX, e.clientY);
    connectRef.current = { source: node.id };
    setConnectPreview({ x1: node.x + NODE_W, y1: node.y + NODE_H / 2, x2: pt.x, y2: pt.y });
  };

  const onInputPortMouseUp = (e: React.MouseEvent, node: NodeData) => {
    e.stopPropagation();
    if (!connectRef.current) return;
    finishConnection(connectRef.current.source, node.id);
  };

  const finishConnection = (source: string, target: string) => {
    connectRef.current = null;
    setConnectPreview(null);
    if (!source || !target || source === target) return;
    if (edges.some((e) => e.source === source && e.target === target)) return;
    if (isReachable(target, source, edges)) {
      setWarning("That connection would create a cycle — blocked.");
      setTimeout(() => setWarning(""), 2200);
      return;
    }
    setEdges((prev) => [...prev, { id: nextId("edge"), source, target }]);
  };

  const onCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.screenX;
      const dy = e.clientY - panStartRef.current.screenY;
      setPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
      return;
    }

    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (dragRef.current) {
      const { nodeId, offsetX, offsetY } = dragRef.current;
      const x = Math.max(0, pt.x - offsetX);
      const y = Math.max(0, pt.y - offsetY);
      setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, x, y } : n)));
    } else if (connectRef.current) {
      setConnectPreview((prev) => (prev ? { ...prev, x2: pt.x, y2: pt.y } : prev));
    }
  };

  const onCanvasMouseUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
    dragRef.current = null;
    if (connectRef.current) {
      connectRef.current = null;
      setConnectPreview(null);
    }
  };

  // Wheel zoom handler
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => Math.min(2.2, Math.max(0.35, prev * zoomFactor)));
  };

  /* ------------------------------ run execution ------------------------------ */

  const handleRun = async () => {
    if (running || nodes.length === 0) return;

    setRunning(true);
    setDoneNodes(new Set());
    setActiveNodes(new Set());
    setExecLog([]);
    setFinalPrompt("");
    setEnhancedPrompt("");
    setGeneratedImageUrl("");
    setImageError("");
    setRightOpen(true);

    // Step 1: Run Input Graph Execution
    const { finalPrompt: assembledPrompt } = await runExecutionPlan(
      nodes,
      edges,
      levels,

      // Node Started
      (id) => {
        setActiveNodes((prev) => {
          const next = new Set(prev);
          next.add(id);
          return next;
        });
      },

      // Node Finished
      (result) => {
        setActiveNodes((prev) => {
          const next = new Set(prev);
          next.delete(result.nodeId);
          return next;
        });

        setDoneNodes((prev) => {
          const next = new Set(prev);
          next.add(result.nodeId);
          return next;
        });

        setExecLog((prev) => [...prev, result]);
      }
    );

    setFinalPrompt(assembledPrompt);

    // Step 2: OpenRouter AI Prompt Enhancer Node Execution
    if (assembledPrompt.trim()) {
      setEnhancing(true);
      setExecLog((prev) => [
        ...prev,
        {
          nodeId: "sys_enhancer",
          label: "AI Prompt Enhancer",
          typeId: "promptEnhancer",
          priority: 998,
          value: "openrouter/free",
          resolvedInput: assembledPrompt,
          output: "Enhancing prompt via OpenRouter openrouter/free model...",
        },
      ]);

      let enhancedResText = "";
      try {
        const result = await enhancePrompt(assembledPrompt);
        enhancedResText = result.enhanced;
        setEnhancedPrompt(result.enhanced);

        setExecLog((prev) =>
          prev.map((item) =>
            item.nodeId === "sys_enhancer"
              ? {
                ...item,
                output: `Enhanced Prompt Ready (${result.model || "openrouter/free"})`,
              }
              : item
          )
        );
      } catch (err: any) {
        console.error("[Workflow] Prompt enhancement failed:", err);
        const failText = "⚠️ Enhancement failed — check console for details.";
        setEnhancedPrompt(failText);
        enhancedResText = assembledPrompt; // Fallback to raw prompt for image gen
      } finally {
        setEnhancing(false);
      }

      // Step 3: Cloudflare Workers AI Image Generation Node Execution
      setImageGenerating(true);
      setExecLog((prev) => [
        ...prev,
        {
          nodeId: "sys_imagegen",
          label: "Cloudflare AI Generator",
          typeId: "imageGen",
          priority: 999,
          value: "post-creation.ahmed0022456.workers.dev",
          resolvedInput: enhancedResText,
          output: "Processing image via Cloudflare Workers AI...",
        },
      ]);

      try {
        const refImgNode = nodes.find((n) => n.typeId === "image" && n.value.trim().length > 0);
        const referenceImage = refImgNode ? refImgNode.value : undefined;

        const imgResult = await generateImageFromPrompt(enhancedResText, referenceImage);

        if (imgResult.status === "success" && imgResult.imageUrl) {
          setGeneratedImageUrl(imgResult.imageUrl);
          setExecLog((prev) =>
            prev.map((item) =>
              item.nodeId === "sys_imagegen"
                ? { ...item, output: "Success: Generated Output Image Ready!" }
                : item
            )
          );
        } else {
          const errMsg = imgResult.errorDetails || "Failed to generate image from Cloudflare Workers API.";
          setImageError(errMsg);
          setExecLog((prev) =>
            prev.map((item) =>
              item.nodeId === "sys_imagegen"
                ? { ...item, output: `Error: ${errMsg}` }
                : item
            )
          );
        }
      } catch (err: any) {
        console.error("[Workflow] Image gen error:", err);
        setImageError(err.message || "Failed to generate image.");
      } finally {
        setImageGenerating(false);
        setRunning(false);
      }
    } else {
      setRunning(false);
    }
  };

  /* --------------------------------- render --------------------------------- */

  const portPos = (node: NodeData, side: "in" | "out") => ({
    x: side === "out" ? node.x + NODE_W : node.x,
    y: node.y + NODE_H / 2,
  });

  const edgePath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = Math.max(60, Math.abs(b.x - a.x) / 2);
    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
  };

  const copyEnhancedPrompt = () => {
    if (!enhancedPrompt) return;
    navigator.clipboard.writeText(enhancedPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div className="app">
      {warning && <div className="warning">{warning}</div>}

      <div className="topbar">
        <div className="topbar-left">
          {onBackToHome && (
            <button className="back-home-btn" onClick={onBackToHome} title="Workflows Menu">
              <ArrowLeft size={16} />
              <span>Workflows Menu</span>
            </button>
          )}

          <div className="brand">
            <div className="brand-mark">
              <GitBranch size={15} color="#0b0d13" />
            </div>
            <div className="workflow-title-wrap">
              <input
                type="text"
                className="workflow-title-input"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                placeholder="Workflow Name..."
              />
              <span className="workflow-sub">Post Flow canvas • AI visual & copy generation engine</span>
            </div>
          </div>
        </div>

        <div className="stats">
          <span><b>{nodes.length}</b> nodes</span>
          <span><b>{edges.length}</b> connections</span>
          <span><b>{levels.length}</b> steps</span>

          <ThemeToggle />

          <button
            className="save-btn"
            onClick={handleSave}
            disabled={saving}
            title="Save workflow to MongoDB"
          >
            {saving ? (
              <Loader2 size={14} className="spin" />
            ) : saveMessage ? (
              <Check size={14} color="#34d399" />
            ) : (
              <Save size={14} />
            )}
            <span>{saving ? "Saving…" : saveMessage ? "Saved!" : "Save Workflow"}</span>
          </button>

          <button className="run-btn" onClick={handleRun} disabled={running || nodes.length === 0}>
            {running || enhancing || imageGenerating ? <Loader2 size={14} className="spin" /> : <Play size={14} />}
            {running
              ? "Running Nodes…"
              : enhancing
                ? "Enhancing Prompt…"
                : imageGenerating
                  ? "Generating Image…"
                  : "Run Workflow"}
          </button>
        </div>
      </div>

      <div className="body">
        <Palette open={leftOpen} onAddNode={addNode} />

        <div className="canvas-wrap">
          <div className="rail-btn" style={{ left: leftOpen ? 236 : 0 }} onClick={() => setLeftOpen((v) => !v)}>
            {leftOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </div>
          <div className="rail-btn" style={{ right: rightOpen ? 320 : 0 }} onClick={() => setRightOpen((v) => !v)}>
            {rightOpen ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </div>

          {/* Floating Zoom & Pan Controls */}
          <div className="canvas-toolbar">
            <button title="Zoom In" onClick={() => setZoom((z) => Math.min(2.2, z * 1.15))}>
              <ZoomIn size={14} />
            </button>

            <span className="zoom-level">{Math.round(zoom * 100)}%</span>

            <button title="Zoom Out" onClick={() => setZoom((z) => Math.max(0.35, z * 0.85))}>
              <ZoomOut size={14} />
            </button>

            <button title="Reset Zoom (1:1)" onClick={() => setZoom(1)}>
              1:1
            </button>

            <button title="Recenter View" onClick={() => { setPan({ x: 40, y: 40 }); setZoom(1); }}>
              <Maximize2 size={14} />
            </button>

            <div className="pan-hint" title="Click & drag background to pan canvas">
              <Move size={12} />
              <span>Pan Canvas</span>
            </div>
          </div>

          <div
            className={`canvas ${isPanning ? "panning" : ""}`}
            ref={canvasRef}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={onCanvasMouseMove}
            onMouseUp={onCanvasMouseUp}
            onMouseLeave={onCanvasMouseUp}
            onWheel={handleWheel}
          >
            {nodes.length === 0 && (
              <div className="empty-hint">
                <div><b>Click a node</b> on the left to add it to the canvas</div>
                <div>Type a value inside each node, connect them, hit Save Workflow or Run Workflow</div>
              </div>
            )}

            {/* Transform Layer for Smooth Infinite Panning & Zooming */}
            <div
              className="canvas-transform"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "0 0",
              }}
            >
              <svg style={{ position: "absolute", inset: 0, width: "3000px", height: "2000px", pointerEvents: "none", overflow: "visible" }}>
                {edges.map((e) => {
                  const a = nodeById[e.source];
                  const b = nodeById[e.target];
                  if (!a || !b) return null;
                  const p1 = portPos(a, "out");
                  const p2 = portPos(b, "in");
                  return (
                    <g key={e.id}>
                      <path d={edgePath(p1, p2)} stroke="var(--signal)" strokeWidth={2} fill="none" strokeDasharray="6 5" opacity={0.8} />
                      <path
                        d={edgePath(p1, p2)}
                        stroke="transparent"
                        strokeWidth={14}
                        fill="none"
                        style={{ pointerEvents: "stroke", cursor: "pointer" }}
                        onClick={() => deleteEdge(e.id)}
                      />
                    </g>
                  );
                })}

                {/* Pipeline visual connections to System AI Execution Nodes */}
                {(enhancing || enhancedPrompt || finalPrompt) && (
                  <path
                    d={edgePath(
                      enhancerInputPos,
                      { x: maxNodePos.x, y: maxNodePos.y + NODE_H / 2 }
                    )}
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fill="none"
                    strokeDasharray="4 4"
                    opacity={0.8}
                  />
                )}
                {(imageGenerating || generatedImageUrl || imageError) && (
                  <path
                    d={edgePath(
                      { x: maxNodePos.x + NODE_W, y: maxNodePos.y + NODE_H / 2 },
                      { x: maxNodePos.x + 340, y: maxNodePos.y + NODE_H / 2 }
                    )}
                    stroke="#EC4899"
                    strokeWidth={2}
                    fill="none"
                    strokeDasharray="4 4"
                    opacity={0.8}
                  />
                )}

                {connectPreview && (
                  <path
                    d={edgePath({ x: connectPreview.x1, y: connectPreview.y1 }, { x: connectPreview.x2, y: connectPreview.y2 })}
                    stroke="var(--signal)"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="none"
                    opacity={0.6}
                  />
                )}
              </svg>

              {/* Render Canvas Input Nodes */}
              {nodes.map((n) => (
                <NodeCard
                  key={n.id}
                  node={n}
                  isActive={activeNodes.has(n.id)}
                  isDone={doneNodes.has(n.id)}
                  onMouseDown={onNodeMouseDown}
                  onValueChange={updateNodeValue}
                  onFileUpload={uploadNodeFile}
                  onDelete={deleteNode}
                  onInputPortMouseUp={onInputPortMouseUp}
                  onOutputPortMouseDown={onOutputPortMouseDown}
                />
              ))}

              {/* ── System Node 1: AI Prompt Enhancer (OpenRouter) ── */}
              {(enhancing || enhancedPrompt || finalPrompt) && (
                <div
                  className={`pipeline-node enhancer-node ${enhancing ? "active" : enhancedPrompt ? "done" : ""}`}
                  style={{ left: maxNodePos.x, top: maxNodePos.y }}
                >
                  <div className="pnode-header">
                    <Sparkles size={14} color="#8B5CF6" />
                    <span>AI Prompt Enhancer</span>
                    <span className="pnode-tag">OpenRouter Free</span>
                  </div>

                  <div className="pnode-body">
                    {enhancing ? (
                      <div className="pnode-loading">
                        <Loader2 size={16} className="spin" color="#8B5CF6" />
                        <span>Enhancing prompt via openrouter/free model…</span>
                      </div>
                    ) : enhancedPrompt ? (
                      <div className="pnode-content">
                        <p>{enhancedPrompt}</p>
                        <button className="copy-btn" onClick={copyEnhancedPrompt}>
                          {copiedPrompt ? <Check size={11} color="#34d399" /> : <Copy size={11} />}
                          <span>{copiedPrompt ? "Copied" : "Copy Prompt"}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pnode-idle">Waiting for workflow execution…</div>
                    )}
                  </div>
                </div>
              )}

              {/* ── System Node 2: Cloudflare AI Image Generator ── */}
              {(imageGenerating || generatedImageUrl || imageError) && (
                <div
                  className={`pipeline-node imagegen-node ${imageGenerating ? "active" : generatedImageUrl ? "done" : imageError ? "error" : ""}`}
                  style={{ left: maxNodePos.x + 340, top: maxNodePos.y }}
                >
                  <div className="pnode-header" style={{ background: "rgba(236, 72, 153, 0.12)" }}>
                    <Wand2 size={14} color="#EC4899" />
                    <span>Cloudflare AI Image</span>
                    <span className="pnode-tag" style={{ background: "#EC4899" }}>Worker API</span>
                  </div>

                  <div className="pnode-body">
                    {imageGenerating ? (
                      <div className="pnode-loading" style={{ color: "#EC4899" }}>
                        <Loader2 size={16} className="spin" color="#EC4899" />
                        <span>Generating image via Cloudflare AI…</span>
                      </div>
                    ) : imageError ? (
                      <div className="pnode-error">
                        <AlertCircle size={14} color="#EF4444" />
                        <span>{imageError}</span>
                      </div>
                    ) : generatedImageUrl ? (
                      <div className="pnode-image-preview">
                        <img src={generatedImageUrl} alt="Cloudflare AI Generated Result" />
                        <a
                          href={generatedImageUrl}
                          download="post-flow-generated-image.png"
                          target="_blank"
                          rel="noreferrer"
                          className="download-link-btn"
                        >
                          <Download size={12} />
                          <span>Download Image</span>
                        </a>
                      </div>
                    ) : (
                      <div className="pnode-idle">Waiting for enhanced prompt…</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <RightPanel
          open={rightOpen}
          nodes={nodes}
          nodeById={nodeById}
          adjacency={adjacency}
          levels={levels}
          execLog={execLog}
          finalPrompt={finalPrompt}
          enhancedPrompt={enhancedPrompt}
          enhancing={enhancing}
          generatedImageUrl={generatedImageUrl}
          imageGenerating={imageGenerating}
          imageError={imageError}
        />
      </div>
    </div>
  );
}
