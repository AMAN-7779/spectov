import React from "react";
import { CreditCard } from "lucide-react";

export function PaymentMethodsChart({ methodSplit }) {
  const maxVol = Math.max(...methodSplit.map((m) => m.volume), 1);

  return (
    <div className="widget-body">
      <div className="widget-subrow">
        <span className="muted-text">
          <CreditCard size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          Settled volume &amp; failure count by payment rail
        </span>
      </div>
      <div className="method-list">
        {methodSplit.map((m) => {
          const pct = Math.round((m.volume / maxVol) * 100);
          return (
            <div key={m.method} className="method-row">
              <div className="method-meta">
                <span className="method-name">{m.method}</span>
                <span className="method-stats">
                  ${m.volume.toFixed(0)} · {m.count} tx
                  {m.failed > 0 && <span className="badge-danger-inline"> · {m.failed} failed</span>}
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
