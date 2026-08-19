import React from "react";
import { NODE_TYPES } from "../lib/nodeTypes";

interface PaletteProps {
  open: boolean;
  onAddNode: (typeId: string) => void;
}

export function Palette({ open, onAddNode }: PaletteProps) {
  return (
    <div className={`palette ${open ? "" : "closed"}`}>
      <div className="panel-title">Input Nodes</div>
      {NODE_TYPES.map((t) => {
        const Icon = t.icon;
        return (
          <div
            key={t.id}
            className="palette-item"
            style={{ "--item-color": t.color } as React.CSSProperties}
            onClick={() => onAddNode(t.id)}
            title={`Add ${t.label}`}
          >
            <div className="palette-icon">
              <Icon size={15} />
            </div>
            <div className="palette-text">
              <div className="name">{t.label}</div>
              <div className="hint">{t.hint}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
