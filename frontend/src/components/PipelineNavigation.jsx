import React from "react";
import { ArrowRight } from "lucide-react";

export function PipelineNavigation({ steps, activeStepId, onSelectStep }) {
  if (!steps || steps.length === 0) return null;

  return (
    <nav className="pipeline-nav" aria-label="Task-specific workflow navigation">
      {steps.map((step, index) => (
        <React.Fragment key={step.id}>
          <button
            type="button"
            aria-current={activeStepId === step.id ? "step" : undefined}
            className={`pipeline-step ${activeStepId === step.id ? "active" : ""}`}
            onClick={() => onSelectStep(step.id)}
          >
            <span className="step-num">{index + 1}</span>
            <span className="step-label">{step.label}</span>
          </button>
          {index < steps.length - 1 && (
            <ArrowRight size={15} className="pipeline-arrow" />
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
