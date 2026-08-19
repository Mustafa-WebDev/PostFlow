import React from "react";
import { Layers, Play, Terminal, Check, Sparkles, Loader2, Image as ImageIcon, Download, AlertCircle } from "lucide-react";
import type { NodeData, AdjacencyList, ExecutionLevels, ExecutionResult } from "../types/types";
import { TYPE_BY_ID } from "../lib/nodeTypes";

interface RightPanelProps {
  open: boolean;
  nodes: NodeData[];
  nodeById: Record<string, NodeData>;
  adjacency: AdjacencyList;
  levels: ExecutionLevels;
  execLog: ExecutionResult[];
  finalPrompt: string;
  enhancedPrompt: string;
  enhancing: boolean;
  generatedImageUrl: string;
  imageGenerating: boolean;
  imageError: string;
}

/** Live, read-only view of the graph: adjacency list, parallel execution
 *  plan, per-node execution log, prompt enhancement, and Cloudflare AI Image Output. */
export function RightPanel({
  open,
  nodes,
  nodeById,
  adjacency,
  levels,
  execLog,
  finalPrompt,
  enhancedPrompt,
  enhancing,
  generatedImageUrl,
  imageGenerating,
  imageError,
}: RightPanelProps) {
  return (
    <div className={`rightpanel ${open ? "" : "closed"}`}>
      <div className="section">
        <h3><Layers size={12} /> Adjacency List</h3>
        {nodes.length === 0 && <div className="empty-note">No nodes yet.</div>}
        {nodes
          .slice()
          .sort((a, b) => a.priority - b.priority)
          .map((n) => {
            const info = adjacency[n.id];
            const type = TYPE_BY_ID[n.typeId] || { color: "#60A5FA" };
            return (
              <div className="adj-row" key={n.id}>
                <div className="adj-head">
                  <div className="adj-dot" style={{ background: type.color }} />
                  <span className="adj-name">{n.label}</span>
                  <span className="adj-prio">P{n.priority}</span>
                </div>
                <div className="adj-list">
                  <span className="lbl">in:</span> {info?.incoming.length ? info.incoming.map((id) => nodeById[id]?.label).join(", ") : "—"}
                  <br />
                  <span className="lbl">out:</span> {info?.outgoing.length ? info.outgoing.map((id) => nodeById[id]?.label).join(", ") : "—"}
                </div>
              </div>
            );
          })}
      </div>

      <div className="section">
        <h3><Play size={12} /> Parallel Execution Plan</h3>
        {levels.length === 0 && <div className="empty-note">Add nodes to see the plan.</div>}
        {levels.map((lvl, i) => (
          <div className="level-row" key={i}>
            <div className="level-tag">step {i + 1}</div>
            {lvl.map((id) => {
              const n = nodeById[id];
              if (!n) return null;
              const type = TYPE_BY_ID[n.typeId] || { color: "#60A5FA" };
              return (
                <span key={id} className="level-chip" style={{ "--chip-color": type.color } as React.CSSProperties}>
                  {n.label}
                </span>
              );
            })}
          </div>
        ))}
        {levels.length > 0 && (
          <>
            <div className="level-row">
              <div className="level-tag">step {levels.length + 1}</div>
              <span className="level-chip" style={{ "--chip-color": "#8B5CF6" } as React.CSSProperties}>
                <Sparkles size={10} style={{ display: "inline", marginRight: 4 }} />
                AI Prompt Enhancer (OpenRouter)
              </span>
            </div>
            <div className="level-row">
              <div className="level-tag">step {levels.length + 2}</div>
              <span className="level-chip" style={{ "--chip-color": "#EC4899" } as React.CSSProperties}>
                <ImageIcon size={10} style={{ display: "inline", marginRight: 4 }} />
                Cloudflare AI Image Gen
              </span>
            </div>
          </>
        )}
      </div>

      <div className="section">
        <h3><Terminal size={12} /> Execution Log</h3>
        {execLog.length === 0 && <div className="empty-note">Run the workflow to see each node execute.</div>}
        {execLog.map((r, i) => (
          <div className="log-row" key={i}>
            <b>{r.label}</b> (p{r.priority}) → {r.output}
            {r.resolvedInput ? <div>from parents: {r.resolvedInput}</div> : null}
          </div>
        ))}
      </div>

      {finalPrompt && (
        <div className="section">
          <h3><Check size={12} /> Final Assembled Prompt</h3>
          <div className="prompt-box">{finalPrompt}</div>
        </div>
      )}

      {(enhancing || enhancedPrompt) && (
        <div className="section">
          <h3><Sparkles size={12} /> AI Enhanced Prompt (OpenRouter)</h3>
          {enhancing ? (
            <div className="enhance-loading">
              <Loader2 size={16} className="spin" />
              <span>Enhancing prompt via OpenRouter free model…</span>
            </div>
          ) : (
            <div className="prompt-box enhanced">{enhancedPrompt}</div>
          )}
        </div>
      )}

      {(imageGenerating || generatedImageUrl || imageError) && (
        <div className="section">
          <h3><ImageIcon size={12} /> Cloudflare AI Output Image</h3>
          {imageGenerating ? (
            <div className="enhance-loading" style={{ color: "#EC4899" }}>
              <Loader2 size={16} className="spin" />
              <span>Generating image via Cloudflare Workers AI…</span>
            </div>
          ) : imageError ? (
            <div className="image-error-box">
              <AlertCircle size={14} />
              <span>{imageError}</span>
            </div>
          ) : generatedImageUrl ? (
            <div className="image-result-box">
              <img src={generatedImageUrl} alt="Generated AI Content" className="generated-img" />
              <a
                href={generatedImageUrl}
                download="post-flow-generated-image.png"
                target="_blank"
                rel="noreferrer"
                className="download-img-btn"
              >
                <Download size={13} />
                Download Generated Image
              </a>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
