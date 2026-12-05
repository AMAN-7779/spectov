import React from "react";
import { AlertCircle, CheckCircle2, Filter } from "lucide-react";

export function FailedTransactionsList({
  transactions,
  selectedTxId,
  onSelectTx,
  failureCodeFilter,
  onClearFailureFilter
}) {
  const failed = transactions.filter((t) => t.status === "failed" || t.status === "flagged");
  const filtered = failureCodeFilter
    ? failed.filter((t) => t.failureCode === failureCodeFilter)
    : failed;

  return (
    <div className="widget-body">
      <div className="widget-subrow">
        <span className="muted-text">
          Select a failed payment to inspect root cause &amp; resolve
        </span>
        {failureCodeFilter && (
          <button type="button" className="chip-btn active" onClick={onClearFailureFilter}>
            <Filter size={12} /> {failureCodeFilter} ×
          </button>
        )}
      </div>

      <div className="tx-queue">
        {filtered.map((tx) => {
          const isSelected = tx.id === selectedTxId;
          const isResolved = tx.resolutionStatus && tx.resolutionStatus !== "unresolved";
          return (
            <button
              key={tx.id}
              type="button"
              className={`tx-queue-item ${isSelected ? "selected" : ""}`}
              onClick={() => onSelectTx(tx.id)}
            >
              <div className="tx-queue-top">
                <span className="tx-id-group">
                  {isResolved ? (
                    <CheckCircle2 size={15} className="icon-success" />
                  ) : (
                    <AlertCircle size={15} className="icon-danger" />
                  )}
                  <strong>{tx.id}</strong>
                  <span className="muted-text">· {tx.customerName}</span>
                </span>
                <span className="tx-amount">${tx.amount.toFixed(2)}</span>
              </div>
              <div className="tx-queue-bottom">
                <span className="code-pill">{tx.failureCode}</span>
                <span className="muted-text">
                  {tx.gateway} · {tx.method}
                  {tx.last4 ? ` ••${tx.last4}` : ""} · {tx.timestamp}
                </span>
                {isResolved && (
                  <span className="status-pill resolved">{tx.resolutionStatus}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
