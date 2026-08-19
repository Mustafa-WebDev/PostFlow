import { Check, Loader2, Type, Upload, X } from "lucide-react";
import type { NodeData } from "../types/types";
import { TYPE_BY_ID } from "../lib/nodeTypes";
import { useRef } from "react";

interface NodeCardProps {
  node: NodeData;
  isActive: boolean; // currently executing
  isDone: boolean; // finished executing on the last run
  onMouseDown: (e: React.MouseEvent, node: NodeData) => void;
  onValueChange: (id: string, value: string, fileName?: string) => void;
  onFileUpload: (id: string, file: File) => void;
  onDelete: (id: string) => void;
  onInputPortMouseUp: (e: React.MouseEvent, node: NodeData) => void;
  onOutputPortMouseDown: (e: React.MouseEvent, node: NodeData) => void;
}

/** A single node on the canvas: draggable, holds the user's input value, exposes two connection ports. */
export function NodeCard({
  node,
  isActive,
  isDone,
  onMouseDown,
  onValueChange,
  onFileUpload,
  onDelete,
  onInputPortMouseUp,
  onOutputPortMouseDown,
}: NodeCardProps) {
  const defaultTypeDef = { id: node.typeId, label: node.label || node.typeId, icon: Type, color: "#60A5FA", hint: "", placeholder: "Enter value..." };
  const type = TYPE_BY_ID[node.typeId] || defaultTypeDef;
  const Icon = type.icon;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onFileUpload(node.id, file);
  };

  const isImageNode = node.typeId === "image";
  const hasImage = isImageNode && node.value.trim().length > 0;

  return (
    <div
      className={`node ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
      style={{ left: node.x, top: node.y }}
      onMouseDown={(e) => onMouseDown(e, node)}
    >
      <div className="node-top" style={{ background: type.color }} />
      <div className="node-priority" style={{ background: type.color }} title="Insertion priority">
        {node.priority}
      </div>
      {(isActive || isDone) && (
        <div className="node-status">
          {isActive ? <Loader2 size={11} className="spin" color="var(--signal)" /> : <Check size={11} color="#34D399" />}
        </div>
      )}
      <div className="node-del" onClick={() => onDelete(node.id)}>
        <X size={11} />
      </div>
      <div className="node-inner">
        <div className="node-icon" style={{ background: `${type.color}2e`, color: type.color }}>
          <Icon size={14} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="node-label">{node.label}</div>
          <div className="node-id">{node.id}</div>

          {isImageNode ? (
            <div className="node-image-container" onMouseDown={(e) => e.stopPropagation()}>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleFileSelect}
              />
              {hasImage ? (
                <div className="node-image-preview-wrapper">
                  <img
                    src={node.value}
                    alt={node.fileName || "Reference Image"}
                    className="node-image-thumb"
                  />
                  <div className="node-image-details">
                    <span className="node-image-filename" title={node.fileName || "Uploaded Image"}>
                      {node.fileName || "Reference Image Attached"}
                    </span>
                    <button
                      type="button"
                      className="node-image-clear-btn"
                      onClick={() => onValueChange(node.id, "", "")}
                      title="Remove image"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="node-image-upload-box">
                  <button
                    type="button"
                    className="node-upload-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={12} />
                    <span>Upload Image</span>
                  </button>
                  <input
                    className="node-input"
                    placeholder="or paste URL..."
                    value={node.value}
                    onChange={(e) => onValueChange(node.id, e.target.value)}
                  />
                </div>
              )}
            </div>
          ) : (
            <input
              className="node-input"
              placeholder={type.placeholder}
              value={node.value}
              onChange={(e) => onValueChange(node.id, e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
            />
          )}
        </div>
      </div>
      <div className="port in" onMouseUp={(e) => onInputPortMouseUp(e, node)} />
      <div className="port out" onMouseDown={(e) => onOutputPortMouseDown(e, node)} />
    </div>
  );
}
