import React from "react";
import { X } from "lucide-react";

export function EngineInspectorModal({ open, onClose, intentResult, layout }) {
  if (!open || !intentResult || !layout) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Why this layout?</h2>
            <p className="muted-text small">
              See which panels your task brings to the top.
            </p>
          </div>
          <button type="button" aria-label="Close layout explanation" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="inspector-section">
          <h3>Your task</h3>
          <div className="inspector-kv">
            <span>Selected task</span>
            <strong>{intentResult.label}</strong>
          </div>
          <div className="inspector-kv">
            <span>Confidence:</span>
            <strong>{Math.round(intentResult.confidence * 100)}%</strong>
          </div>
          <div className="inspector-signals">
            {intentResult.matchedSignals.map((sig, i) => (
              <span key={i} className="signal-chip">{sig}</span>
            ))}
          </div>
        </div>

        <div className="inspector-section">
          <h3>Display settings</h3>
          <div className="inspector-grid-meta">
            <div>Mode: <strong>{layout.layoutMode}</strong></div>
            <div>Density: <strong>{layout.density}</strong></div>
            <div>Columns: <strong>{layout.columns}</strong></div>
            <div>Device: <strong>{layout.device}</strong></div>
            <div>Urgency: <strong>{layout.urgency}</strong></div>
            <div>Display: <strong>{layout.accessibility ? "High Contrast" : "Standard"}</strong></div>
          </div>
        </div>

        <div className="inspector-section">
          <h3>Panel order</h3>
          <div className="inspector-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Widget</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Scoring Factors</th>
                </tr>
              </thead>
              <tbody>
                {layout.widgets.map((w) => (
                  <tr key={w.id}>
                    <td><strong>{w.title}</strong></td>
                    <td className="mono">{w.priorityScore}</td>
                    <td>
                      <span className={`status-pill ${w.visible ? "succeeded" : "unresolved"}`}>
                        {w.visible ? "Visible" : "Collapsed"}
                      </span>
                    </td>
                    <td className="muted-text small">{w.reasons.join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
