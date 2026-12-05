import React from "react";
import { Pin, EyeOff } from "lucide-react";

export function WidgetCard({
  widget,
  isHighlighted,
  onPin,
  onHide,
  children
}) {
  return (
    <article
      data-panel
      id={`widget-${widget.id}`}
      className={`widget-card span-${widget.colSpan} ${isHighlighted ? "highlighted" : ""}`}
    >
      <div className="widget-header">
        <div className="widget-title-group">
          <h2 className="widget-title">{widget.title}</h2>

        </div>
        <div className="widget-controls">
          <button
            type="button"
            className={`icon-btn ${widget.userDelta > 0 ? "pinned" : ""}`}
            onClick={() => onPin(widget.id)}
            title="Boost priority of this widget for this intent"
          >
            <Pin size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onHide(widget.id)}
            title="Deprioritize / hide this widget for this intent"
          >
            <EyeOff size={14} />
          </button>
        </div>
      </div>
      {children}
    </article>
  );
}
