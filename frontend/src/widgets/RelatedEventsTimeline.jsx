import React from "react";
import { Activity } from "lucide-react";

export function RelatedEventsTimeline({ selectedTx }) {
  const events = selectedTx?.relatedEvents || [];

  return (
    <div className="widget-body">
      <div className="widget-subrow">
        <span className="muted-text">
          <Activity size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          {selectedTx ? `Trace for ${selectedTx.id} (${selectedTx.orderId})` : "No transaction selected"}
        </span>
      </div>

      {events.length > 0 ? (
        <ol className="events-timeline">
          {events.map((ev, idx) => (
            <li key={idx} className={`event-item level-${ev.type}`}>
              <span className="event-dot" />
              <div className="event-content">
                <span className="event-time">{ev.time}</span>
                <span className="event-msg">{ev.message}</span>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-state">
          Select a failed or flagged transaction to view gateway &amp; 3DS trace events.
        </div>
      )}
    </div>
  );
}
