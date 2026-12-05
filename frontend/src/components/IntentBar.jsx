import React from "react";
import { Activity, LayoutDashboard, ChartNoAxesCombined, CircleAlert, ShieldCheck, Contrast, SlidersHorizontal, Flame, Search } from "lucide-react";

const tasks = [
  { id: "default_overview", label: "Overview", title: "Payment overview", query: "", icon: LayoutDashboard },
  { id: "sales_overview", label: "Sales", title: "Sales performance", query: "How are sales today?", icon: ChartNoAxesCombined },
  { id: "investigate_failures", label: "Failed payments", title: "Investigate failed payments", query: "Investigate today's failed transactions.", icon: CircleAlert },
  { id: "risk_compliance", label: "Risk review", title: "Review flagged payments", query: "Check high-risk fraud and compliance alerts", icon: ShieldCheck }
];

export function IntentBar({ query, onQueryChange, onSubmitQuery, urgency, onToggleUrgency, accessibility,
  onToggleAccessibility, onOpenInspector, loading, activeIntent, kpis }) {
  const active = tasks.find(task => task.id === activeIntent) || tasks[0];
  const choose = task => { onQueryChange(task.query); onSubmitQuery(task.query, task.id); };
  return <header className="workspace-header">
    <div className="workspace-toolbar">
      <div className="workspace-brand"><Activity aria-hidden="true"/>WebMorph</div>
      <div className="workspace-tools">
        <button onClick={onToggleUrgency} aria-pressed={urgency === "critical"}><Flame size={15}/>{urgency === "critical" ? "End simulation" : "Simulate an incident"}</button>
        <button onClick={onToggleAccessibility} aria-pressed={accessibility}><Contrast size={15}/>High contrast</button>
        <button onClick={onOpenInspector} disabled={!kpis}><SlidersHorizontal size={15}/>Why this layout?</button>
      </div>
    </div>
    <div className="workspace-hero">
      <div className="hero-copy"><p className="workspace-label">Payments workspace</p>
        <h1 key={active.id}>{active.title}</h1>
        <form className="task-search" onSubmit={event => {event.preventDefault(); onSubmitQuery(query);}}>
          <Search size={18} aria-hidden="true"/>
          <input aria-label="Describe your task" placeholder="Ask a question about your payments" maxLength={1000} value={query} onChange={event => onQueryChange(event.target.value)}/>
          <button disabled={loading}>{loading ? "Updating…" : "Update view"}</button>
        </form>
      </div>
      {kpis && <section className="attention-card" aria-label="Payments needing attention">
        <h2>Needs attention</h2>
        <button onClick={() => choose(tasks[2])}><span><CircleAlert size={16}/>Failed payments</span><strong>{kpis.failedCount}</strong></button>
        <button onClick={() => choose(tasks[3])}><span><ShieldCheck size={16}/>Compliance holds</span><strong>{kpis.flaggedCount}</strong></button>
      </section>}
    </div>
    <nav className="task-tabs" aria-label="Payment workspaces">{tasks.map(task => <button key={task.id}
      aria-current={active.id === task.id ? "page" : undefined} onClick={() => choose(task)}>
      <task.icon size={16}/>{task.label}</button>)}</nav>
  </header>;
}
