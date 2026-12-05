const INTENT_CATALOG = {
  investigate_failures: {
    label: "Failure Investigation",
    description: "Diagnose failed payments, inspect root causes, trace events, and resolve issues.",
    keywords: [
      { term: "failed", weight: 4 },
      { term: "failing", weight: 4 },
      { term: "fail", weight: 3 },
      { term: "investigate", weight: 4 },
      { term: "root cause", weight: 5 },
      { term: "why", weight: 2 },
      { term: "error", weight: 3 },
      { term: "decline", weight: 3 },
      { term: "declined", weight: 3 },
      { term: "timeout", weight: 3 },
      { term: "3ds", weight: 3 },
      { term: "broken", weight: 3 },
      { term: "troubleshoot", weight: 4 },
      { term: "issue", weight: 2 },
      { term: "card", weight: 1 }
    ]
  },
  sales_overview: {
    label: "Sales & Revenue Overview",
    description: "Track today's revenue, hourly sales trends, and payment method performance.",
    keywords: [
      { term: "sales", weight: 4 },
      { term: "revenue", weight: 4 },
      { term: "how are", weight: 3 },
      { term: "today", weight: 2 },
      { term: "hourly", weight: 4 },
      { term: "trend", weight: 3 },
      { term: "volume", weight: 3 },
      { term: "earnings", weight: 4 },
      { term: "performance", weight: 3 },
      { term: "growth", weight: 3 },
      { term: "chart", weight: 2 }
    ]
  },
  risk_compliance: {
    label: "Risk & Compliance Review",
    description: "Inspect high-risk flagged transactions, fraud signals, and compliance holds.",
    keywords: [
      { term: "risk", weight: 4 },
      { term: "fraud", weight: 5 },
      { term: "compliance", weight: 5 },
      { term: "flagged", weight: 4 },
      { term: "suspicious", weight: 4 },
      { term: "security", weight: 3 },
      { term: "alert", weight: 3 },
      { term: "audit", weight: 3 },
      { term: "block", weight: 2 }
    ]
  },
  default_overview: {
    label: "Full Operations Dashboard",
    description: "Unfiltered 12-widget command center showing all operational metrics.",
    keywords: [
      { term: "all", weight: 3 },
      { term: "full", weight: 4 },
      { term: "default", weight: 4 },
      { term: "everything", weight: 4 },
      { term: "reset", weight: 4 },
      { term: "dashboard", weight: 2 }
    ]
  }
};

export function getIntentCatalog() {
  return Object.entries(INTENT_CATALOG).map(([id, meta]) => ({
    id,
    label: meta.label,
    description: meta.description
  }));
}

export function detectIntent({ query = "", intentOverride = null, urgency = "normal", preferences = {} }) {
  const normalized = query.trim().toLowerCase();

  if (intentOverride && INTENT_CATALOG[intentOverride]) {
    return {
      intent: intentOverride,
      label: INTENT_CATALOG[intentOverride].label,
      description: INTENT_CATALOG[intentOverride].description,
      confidence: 1.0,
      matchedSignals: ["User explicit override"],
      overridden: true
    };
  }

  // Check learned user corrections for exact or close query matches
  const learned = (preferences.intentCorrections || []).find(
    (c) => c.query.toLowerCase() === normalized
  );
  if (learned && INTENT_CATALOG[learned.toIntent]) {
    return {
      intent: learned.toIntent,
      label: INTENT_CATALOG[learned.toIntent].label,
      description: INTENT_CATALOG[learned.toIntent].description,
      confidence: 0.96,
      matchedSignals: [`Learned from previous feedback: "${learned.query}"`],
      overridden: false,
      learned: true
    };
  }

  // If urgency is critical and no specific query was entered, auto-morph to failure triage
  if (urgency === "critical" && !normalized) {
    return {
      intent: "investigate_failures",
      label: INTENT_CATALOG.investigate_failures.label,
      description: INTENT_CATALOG.investigate_failures.description,
      confidence: 0.92,
      matchedSignals: ["Urgency spike detected -> auto-switching to incident triage"],
      overridden: false
    };
  }

  if (!normalized) {
    return {
      intent: "default_overview",
      label: INTENT_CATALOG.default_overview.label,
      description: INTENT_CATALOG.default_overview.description,
      confidence: 1.0,
      matchedSignals: ["Default workspace view (no active task query)"],
      overridden: false
    };
  }

  let bestIntent = "default_overview";
  let bestScore = 0;
  let bestSignals = [];

  for (const [intentId, config] of Object.entries(INTENT_CATALOG)) {
    let score = 0;
    const signals = [];
    for (const kw of config.keywords) {
      if (normalized.includes(kw.term)) {
        score += kw.weight;
        signals.push(`Matched "${kw.term}" (+${kw.weight})`);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intentId;
      bestSignals = signals;
    }
  }

  const confidence = bestScore === 0 ? 0.55 : Math.min(0.98, 0.62 + bestScore * 0.05);

  return {
    intent: bestIntent,
    label: INTENT_CATALOG[bestIntent].label,
    description: INTENT_CATALOG[bestIntent].description,
    confidence: Number(confidence.toFixed(2)),
    matchedSignals: bestSignals.length ? bestSignals : ["Fallback to general operations view"],
    overridden: false
  };
}
