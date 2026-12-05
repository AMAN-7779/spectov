const WIDGET_REGISTRY = [
  { id: "kpi_revenue", title: "Today's Revenue", category: "kpi" },
  { id: "kpi_success_rate", title: "Payment Success Rate", category: "kpi" },
  { id: "kpi_failed_count", title: "Failed Transactions", category: "kpi" },
  { id: "kpi_avg_ticket", title: "Average Order Value", category: "kpi" },
  { id: "hourly_sales_chart", title: "Hourly Sales & Volume", category: "analytics" },
  { id: "failed_transactions_list", title: "Failed Payments Queue", category: "investigation" },
  { id: "root_cause_panel", title: "Root Cause Diagnostics", category: "investigation" },
  { id: "related_events_timeline", title: "Related Gateway Events", category: "investigation" },
  { id: "resolution_workbench", title: "Resolution Actions", category: "investigation" },
  { id: "payment_methods_chart", title: "Payment Method Split", category: "analytics" },
  { id: "risk_alerts_feed", title: "High-Risk & Compliance Alerts", category: "risk" },
  { id: "recent_transactions_table", title: "All Recent Transactions", category: "table" }
];

export const isDashboardWidget = id => WIDGET_REGISTRY.some(widget => widget.id === id);

const INTENT_PROFILES = {
  investigate_failures: {
    layoutMode: "pipeline",
    navigationSteps: [
      { id: "failed_transactions_list", step: 1, label: "Failed Transactions" },
      { id: "root_cause_panel", step: 2, label: "Root Cause" },
      { id: "related_events_timeline", step: 3, label: "Related Events" },
      { id: "resolution_workbench", step: 4, label: "Resolution" }
    ],
    baseScores: {
      failed_transactions_list: 98,
      root_cause_panel: 94,
      related_events_timeline: 90,
      resolution_workbench: 88,
      kpi_failed_count: 82,
      kpi_success_rate: 76,
      risk_alerts_feed: 42,
      recent_transactions_table: 35,
      hourly_sales_chart: 25,
      kpi_revenue: 22,
      payment_methods_chart: 18,
      kpi_avg_ticket: 12
    },
    visibilityThreshold: 65
  },
  sales_overview: {
    layoutMode: "focused_grid",
    navigationSteps: [
      { id: "kpi_revenue", step: 1, label: "Revenue Snapshot" },
      { id: "hourly_sales_chart", step: 2, label: "Hourly Sales Trend" },
      { id: "payment_methods_chart", step: 3, label: "Method Breakdown" },
      { id: "recent_transactions_table", step: 4, label: "Hour Transactions" }
    ],
    baseScores: {
      kpi_revenue: 98,
      hourly_sales_chart: 96,
      kpi_success_rate: 88,
      kpi_avg_ticket: 84,
      payment_methods_chart: 82,
      recent_transactions_table: 78,
      kpi_failed_count: 48,
      failed_transactions_list: 30,
      root_cause_panel: 20,
      related_events_timeline: 15,
      resolution_workbench: 10,
      risk_alerts_feed: 25
    },
    visibilityThreshold: 65
  },
  risk_compliance: {
    layoutMode: "focused_grid",
    navigationSteps: [
      { id: "risk_alerts_feed", step: 1, label: "Flagged Alerts" },
      { id: "root_cause_panel", step: 2, label: "Risk Signals" },
      { id: "related_events_timeline", step: 3, label: "Audit Trail" },
      { id: "resolution_workbench", step: 4, label: "Hold / Release" }
    ],
    baseScores: {
      risk_alerts_feed: 98,
      root_cause_panel: 90,
      related_events_timeline: 86,
      resolution_workbench: 84,
      kpi_failed_count: 74,
      recent_transactions_table: 70,
      kpi_success_rate: 50,
      kpi_revenue: 40,
      failed_transactions_list: 45,
      hourly_sales_chart: 20,
      payment_methods_chart: 20,
      kpi_avg_ticket: 15
    },
    visibilityThreshold: 65
  },
  default_overview: {
    layoutMode: "full_dashboard",
    navigationSteps: [
      { id: "kpi_revenue", step: 1, label: "All KPIs" },
      { id: "hourly_sales_chart", step: 2, label: "Charts" },
      { id: "failed_transactions_list", step: 3, label: "Queues" },
      { id: "recent_transactions_table", step: 4, label: "Transactions" }
    ],
    baseScores: {
      kpi_revenue: 80,
      kpi_success_rate: 79,
      kpi_failed_count: 78,
      kpi_avg_ticket: 77,
      hourly_sales_chart: 75,
      payment_methods_chart: 74,
      failed_transactions_list: 73,
      risk_alerts_feed: 72,
      root_cause_panel: 71,
      related_events_timeline: 70,
      resolution_workbench: 69,
      recent_transactions_table: 68
    },
    visibilityThreshold: 0
  }
};

export function computeAdaptiveLayout({
  intent,
  device = "desktop",
  viewportWidth = 1280,
  urgency = "normal",
  accessibility = false,
  preferences = {}
}) {
  const profile = INTENT_PROFILES[intent] || INTENT_PROFILES.default_overview;
  const userWeights = (preferences.widgetWeights && preferences.widgetWeights[intent]) || {};

  // Determine density from accessibility, device, and urgency
  let density = "comfortable";
  if (accessibility) {
    density = "accessible";
  } else if (urgency === "critical" || intent === "investigate_failures") {
    density = "compact";
  }

  // Responsive column count
  const columns = viewportWidth < 768 || device === "mobile" ? 1 : viewportWidth < 1100 || device === "tablet" ? 2 : 4;

  const scoredWidgets = WIDGET_REGISTRY.map((widget) => {
    let score = profile.baseScores[widget.id] ?? 50;
    const reasons = [`Base intent relevance: ${score}`];

    // Urgency boost for failure & risk widgets
    if (urgency === "critical" && (widget.category === "investigation" || widget.id === "kpi_failed_count")) {
      score += 14;
      reasons.push("Urgency spike boost (+14)");
    }

    // User feedback adaptation (pin/boost or hide)
    const userDelta = userWeights[widget.id] || 0;
    if (userDelta !== 0) {
      score += userDelta;
      reasons.push(`User preference adaptation (${userDelta > 0 ? "+" : ""}${userDelta})`);
    }

    // Mobile simplification: deprioritize wide secondary tables unless explicitly boosted
    if (columns === 1 && widget.id === "recent_transactions_table" && userDelta <= 0) {
      score -= 10;
      reasons.push("Compact mobile viewport adjustment (-10)");
    }

    const visible = userDelta > 0 || (userDelta === 0 && score >= profile.visibilityThreshold);

    // Determine optimal grid span
    let colSpan = 1;
    if (columns === 1) {
      colSpan = 1;
    } else if (widget.category === "kpi") {
      colSpan = 1;
    } else if (widget.id === "recent_transactions_table" || widget.id === "hourly_sales_chart") {
      colSpan = columns >= 4 ? 2 : columns;
    } else if (widget.category === "investigation" || widget.category === "risk") {
      colSpan = columns >= 4 ? 2 : columns;
    }

    return {
      ...widget,
      priorityScore: Math.max(0, Math.min(120, score)),
      visible,
      colSpan,
      userDelta,
      reasons
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    layoutMode: profile.layoutMode,
    density,
    columns,
    device,
    urgency,
    accessibility,
    navigationSteps: profile.navigationSteps,
    widgets: scoredWidgets
  };
}
