import React from "react";
import { Cpu, Filter } from "lucide-react";

export function RootCausePanel({
  selectedTx,
  failureBreakdown,
  failureCodeFilter,
  onFilterByCode
}) {
  return (
    <div className="widget-body">
      {selectedTx ? (
        <div className="diagnosis-box">
          <div className="diagnosis-header">
            <span className="code-pill large">{selectedTx.failureCode || "OK"}</span>
            <span className="muted-text">
              Gateway: <strong>{selectedTx.gateway}</strong> · Risk Score:{" "}
              <strong>{selectedTx.riskScore}/100</strong>
            </span>
          </div>
          <p className="diagnosis-reason">
            {selectedTx.failureReason || "No failure reason recorded for this transaction."}
          </p>
        </div>
      ) : (
        <p className="muted-text">Select a failed transaction to inspect its root cause.</p>
      )}

      <div className="breakdown-section">
        <div className="section-mini-title">
          <Cpu size={13} /> Click a failure code to filter matching payments
        </div>
        <div className="breakdown-grid">
          {failureBreakdown.map((item) => {
            const active = failureCodeFilter === item.code;
            return (
              <button
                key={item.code}
                type="button"
                className={`breakdown-card ${active ? "active" : ""}`}
                onClick={() => onFilterByCode(active ? null : item.code)}
              >
                <div className="breakdown-top">
                  <span className="code-pill">{item.code}</span>
                  <Filter size={12} />
                </div>
                <div className="breakdown-stats">
                  <strong>{item.count}</strong> payments · ${item.totalAmount.toFixed(0)} at risk
                </div>
                <div className="muted-text small">{item.gateways.join(", ")}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
