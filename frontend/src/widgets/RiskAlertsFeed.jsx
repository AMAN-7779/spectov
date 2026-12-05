import React from "react";
import { ShieldAlert } from "lucide-react";

export function RiskAlertsFeed({ transactions, selectedTxId, onSelectTx }) {
  const highRisk = transactions.filter((t) => t.status === "flagged" || t.riskScore >= 70);

  return (
    <div className="widget-body">
      <div className="widget-subrow">
        <span className="muted-text">
          <ShieldAlert size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          Transactions held by velocity or BIN mismatch rules
        </span>
      </div>
      <div className="tx-queue">
        {highRisk.map((tx) => (
          <button
            key={tx.id}
            type="button"
            className={`tx-queue-item risk ${tx.id === selectedTxId ? "selected" : ""}`}
            onClick={() => onSelectTx(tx.id)}
          >
            <div className="tx-queue-top">
              <strong>
                {tx.id} · {tx.customerName}
              </strong>
              <span className="risk-badge">Risk {tx.riskScore}/100</span>
            </div>
            <div className="tx-queue-bottom">
              <span className="muted-text">{tx.failureReason}</span>
              <span className="tx-amount">${tx.amount.toFixed(2)}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
