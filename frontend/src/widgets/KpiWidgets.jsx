import React from "react";
import { DollarSign, CheckCircle2, AlertTriangle, ShoppingBag } from "lucide-react";

export function KpiCard({ widgetId, kpis }) {
  const configs = {
    kpi_revenue: {
      label: "Today's Revenue",
      value: `$${kpis.totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
      sub: `${kpis.totalTransactions} total attempts`,
      icon: DollarSign,
      tone: "accent"
    },
    kpi_success_rate: {
      label: "Payment Success Rate",
      value: `${kpis.successRate}%`,
      sub: kpis.successRate >= 95 ? "Meets the 95% target" : "Below the 95% target",
      icon: CheckCircle2,
      tone: kpis.successRate < 95 ? "warning" : "success"
    },
    kpi_failed_count: {
      label: "Failed Transactions",
      value: kpis.failedCount,
      sub: `${kpis.flaggedCount} compliance holds`,
      icon: AlertTriangle,
      tone: "danger"
    },
    kpi_avg_ticket: {
      label: "Average Order Value",
      value: `$${kpis.avgTicket.toFixed(2)}`,
      sub: "Across succeeded orders",
      icon: ShoppingBag,
      tone: "neutral"
    }
  };

  const cfg = configs[widgetId];
  if (!cfg) return null;
  const Icon = cfg.icon;

  return (
    <div data-panel id={`widget-${widgetId}`} className={`kpi-card tone-${cfg.tone}`}>
      <div className="kpi-header">
        <span className="kpi-label">{cfg.label}</span>
        <span className="kpi-icon">
          <Icon size={16} />
        </span>
      </div>
      <div className="kpi-value">{cfg.value}</div>
      <div className="kpi-sub">{cfg.sub}</div>
    </div>
  );
}
