import React from "react";
import { BarChart3, X } from "lucide-react";

export function HourlySalesChart({ hourlySales, selectedHour, onSelectHour }) {
  const maxRev = Math.max(...hourlySales.map((h) => h.revenue), 1);

  return (
    <div className="widget-body">
      <div className="widget-subrow">
        <span className="muted-text">
          <BarChart3 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          Click any hour bar to filter transactions below
        </span>
        {selectedHour && (
          <button
            type="button"
            className="chip-btn active"
            onClick={() => onSelectHour(null)}
          >
            Filtered: {selectedHour} <X size={12} />
          </button>
        )}
      </div>

      <div className="hourly-chart">
        {hourlySales.map((item, index) => {
          const heightPct = (item.revenue / maxRev) * 100;
          const isSelected = selectedHour === item.hour;
          return (
            <button
              style={{ "--bar-index": index }}
              aria-pressed={isSelected}
              key={item.hour}
              type="button"
              className={`hour-col ${isSelected ? "selected" : ""}`}
              onClick={() => onSelectHour(isSelected ? null : item.hour)}
              title={`${item.hour} — $${item.revenue.toFixed(2)} (${item.totalCount} tx, ${item.failedCount} failed)`}
            >
              <span className="hour-amount">
                {item.revenue > 0 ? `$${Math.round(item.revenue)}` : "$0"}
              </span>
              <div className="hour-bar-track">
                <div className="hour-bar-fill" style={{ height: `${heightPct}%` }} />
                {item.failedCount > 0 && (
                  <span className="hour-fail-dot" title={`${item.failedCount} failed`} />
                )}
              </div>
              <span className="hour-label">{item.hour.slice(0, 2)}h</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
