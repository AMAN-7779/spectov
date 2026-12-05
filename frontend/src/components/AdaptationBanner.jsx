import React from "react";
import { Cpu, RotateCcw } from "lucide-react";

const layoutExplanation = {
  investigate_failures: "Failed payments come first so you can select a payment, trace the error and choose what to do next.",
  sales_overview: "Sales charts come first so you can compare revenue by hour and payment method.",
  risk_compliance: "Flagged payments come first so you can review risk signals before deciding how to handle a hold.",
  default_overview: "All panels are available. Choose a task to bring the most relevant ones to the top."
};

export function AdaptationBanner({
  intentResult,
  intentCatalog,
  layout,
  onCorrectIntent,
  onResetPreferences,
  hasCustomPreferences
}) {
  if (!intentResult || !layout) return null;

  return (
    <section className="adaptation-banner">
      <div className="adaptation-info">
        <span className="adaptation-badge">
          <Cpu size={14} /> Current task <strong>{intentResult.label}</strong>
        </span>
        {intentResult.learned && (
          <span className="meta-tag learned">Learned from your feedback</span>
        )}
        <p className="layout-reason" role="status">{layoutExplanation[intentResult.intent]}</p>
      </div>

      <div className="adaptation-actions">
        <label className="correction-label">
          <span>Change task</span>
          <select
            className="correction-select"
            value={intentResult.intent}
            onChange={(e) => onCorrectIntent(e.target.value)}
          >
            {intentCatalog.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {hasCustomPreferences && (
          <button
            type="button"
            className="reset-pref-btn"
            onClick={onResetPreferences}
            title="Reset learned intent corrections & widget pins"
          >
            <RotateCcw size={13} /> Reset my preferences
          </button>
        )}
      </div>
    </section>
  );
}
