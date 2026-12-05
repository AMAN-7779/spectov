import React, { useEffect, useState, useCallback, useRef } from "react";
import { requestApi, fetchMorphedLayout, sendFeedback, resolveTransaction } from "./api/webmorphApi.js";
import { PaymentTrace } from "./components/PaymentTrace.jsx";
import { IntentBar } from "./components/IntentBar.jsx";
import { AdaptationBanner } from "./components/AdaptationBanner.jsx";
import { PipelineNavigation } from "./components/PipelineNavigation.jsx";
import { WidgetCard } from "./components/WidgetCard.jsx";
import { EngineInspectorModal } from "./components/EngineInspectorModal.jsx";

import { KpiCard } from "./widgets/KpiWidgets.jsx";
import { HourlySalesChart } from "./widgets/HourlySalesChart.jsx";
import { PaymentMethodsChart } from "./widgets/PaymentMethodsChart.jsx";
import { FailedTransactionsList } from "./widgets/FailedTransactionsList.jsx";
import { RootCausePanel } from "./widgets/RootCausePanel.jsx";
import { RelatedEventsTimeline } from "./widgets/RelatedEventsTimeline.jsx";
import { ResolutionWorkbench } from "./widgets/ResolutionWorkbench.jsx";
import { RiskAlertsFeed } from "./widgets/RiskAlertsFeed.jsx";
import { RecentTransactionsTable } from "./widgets/RecentTransactionsTable.jsx";

import { usePanelMotion } from "./components/usePanelMotion.js";

function getDeviceClass(width) {
  if (width < 768) return "mobile";
  if (width < 1100) return "tablet";
  return "desktop";
}

export default function App() {
  const [workflowStep, setWorkflowStep] = useState(null);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [query, setQuery] = useState("");
  const [intentOverride, setIntentOverride] = useState(null);
  const [urgency, setUrgency] = useState("normal");
  const [accessibility, setAccessibility] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const [device, setDevice] = useState(() => getDeviceClass(window.innerWidth));

  const [morphState, setMorphState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedHour, setSelectedHour] = useState(null);
  const [selectedTxId, setSelectedTxId] = useState("TX-9042");
  const [failureCodeFilter, setFailureCodeFilter] = useState(null);
  const [highlightedWidgetId, setHighlightedWidgetId] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const [incidentReceipt, setIncidentReceipt] = useState("");
  const incidentRequest = useRef(null);
  const incidentBusy = useRef(false);
  const latestRequest = useRef(0);
  const { container, capturePositions } = usePanelMotion(morphState?.layout, accessibility);

  const runMorph = useCallback(
    async ({
      nextSelection = selectedTxId,
      nextQuery = submittedQuery,
      nextOverride = intentOverride,
      nextUrgency = urgency,
      nextA11y = accessibility,
      nextDevice = device,
      nextWidth = viewportWidth
    } = {}) => {
      const request = ++latestRequest.current;
      setLoading(true);
      setError("");
      try {
        const res = await fetchMorphedLayout({
          query: nextQuery,
          intentOverride: nextOverride,
          urgency: nextUrgency,
          accessibility: nextA11y,
          device: nextDevice,
          viewportWidth: nextWidth
        });
        if (request !== latestRequest.current) return;
        capturePositions();
        setMorphState(res);

        // Ensure selectedTxId points to a relevant failed/flagged tx if current isn't found
        const txs = res.data.transactions;
        const requiredStatus = { investigate_failures: "failed", risk_compliance: "flagged" }[res.intentResult.intent];
        if (!txs.some(t => t.id === nextSelection && (!requiredStatus || t.status === requiredStatus))) {
          const firstFailed = txs.find(t => requiredStatus ? t.status === requiredStatus : ["failed", "flagged"].includes(t.status));
          if (firstFailed) setSelectedTxId(firstFailed.id);
        }
      } catch (err) {
        if (request === latestRequest.current) setError(err.message || "Unable to reach WebMorph backend");
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [submittedQuery, intentOverride, urgency, accessibility, device, viewportWidth, selectedTxId]
  );

  useEffect(() => {
    runMorph();
  }, []);

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const nextDev = getDeviceClass(w);
      setViewportWidth(w);
      if (nextDev !== device) {
        setDevice(nextDev);
        runMorph({ nextDevice: nextDev, nextWidth: w });
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [device, runMorph]);

  const handleSubmitQuery = (submittedQuery, chosenIntent = null) => {
    setSubmittedQuery(submittedQuery);
    setWorkflowStep(null);
    setIntentOverride(chosenIntent);
    setSelectedHour(null);
    setFailureCodeFilter(null);
    runMorph({ nextQuery: submittedQuery, nextOverride: chosenIntent });
  };

  const handleToggleUrgency = async () => {
    if (incidentBusy.current) return;
    if (urgency === "critical") {
      setUrgency("normal");
      setIncidentReceipt("");
      return runMorph({ nextUrgency: "normal" });
    }
    incidentBusy.current = true;
    incidentRequest.current ??= crypto.randomUUID().replaceAll("-", "").slice(0,12);
    try {
      const { id } = await requestApi("/incidents", {requestId:incidentRequest.current});
      incidentRequest.current = null;
      setIncidentReceipt(id);
      setUrgency("critical");
      setWorkflowStep(null);
      setFailureCodeFilter(null);
      setSelectedTxId(id);
      const goal = "Investigate today's failed transactions.";
      setQuery(goal);
      setSubmittedQuery(goal);
      setIntentOverride("investigate_failures");
      await runMorph({nextQuery:goal,nextOverride:"investigate_failures",nextUrgency:"critical",nextSelection:id});
    } catch (reason) { setError(reason.message); }
    finally { incidentBusy.current = false; }
  };

  const handleToggleAccessibility = () => {
    const nextA11y = !accessibility;
    setAccessibility(nextA11y);
    runMorph({ nextA11y });
  };

  const handleCorrectIntent = async (toIntent) => {
    const currentIntent = morphState?.intentResult?.intent;
    setWorkflowStep(null);
    setIntentOverride(toIntent);
    if (submittedQuery.trim()) {
      await sendFeedback({
        type: "intent_correction",
        query: submittedQuery,
        fromIntent: currentIntent,
        toIntent
      });
    }
    runMorph({ nextOverride: toIntent });
  };

  const handlePinWidget = async (widgetId) => {
    const currentIntent = morphState?.intentResult?.intent;
    await sendFeedback({ type: "widget_pin", fromIntent: currentIntent, widgetId });
    runMorph();
  };

  const handleHideWidget = async (widgetId) => {
    const currentIntent = morphState?.intentResult?.intent;
    await sendFeedback({ type: "widget_hide", fromIntent: currentIntent, widgetId });
    runMorph();
  };

  const handleResetPreferences = async () => {
    await sendFeedback({ type: "widget_reset" });
    setIntentOverride(null);
    runMorph({ nextOverride: null });
  };

  const handleResolveTx = async (txId, action, note, requestId) => {
    setResolving(true);
    try {
      await resolveTransaction(txId, { action, note, requestId });
      await runMorph();
    } finally {
      setResolving(false);
    }
  };

  const handleSelectStep = (widgetId) => {
    setHighlightedWidgetId(widgetId);
    const el = document.getElementById(`widget-${widgetId}`);
    if (el) el.scrollIntoView({ behavior: accessibility || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    setTimeout(() => setHighlightedWidgetId(null), 1600);
  };

  const layout = morphState?.layout;
  const data = morphState?.data;
  const intentResult = morphState?.intentResult;
  const prefs = morphState?.preferences;

  const selectedTx = data?.transactions?.find((t) => t.id === selectedTxId) || null;
  const visibleWidgets = layout?.widgets?.filter((w) => w.visible) || [];
  const collapsedWidgets = layout?.widgets?.filter((w) => !w.visible) || [];

  const kpiWidgets = visibleWidgets.filter((w) => w.category === "kpi");
  const mainWidgets = visibleWidgets.filter((w) => w.category !== "kpi");

  const guided = layout?.layoutMode === "pipeline";
  const steps = layout?.navigationSteps.filter(step => visibleWidgets.some(widget => widget.id === step.id)) || [];
  const activeStep = guided && (steps.find(step => step.id === workflowStep) || steps[0]);
  const activeIndex = steps.indexOf(activeStep);
  const nextStep = steps[activeIndex + 1];
  const otherPanels = guided ? mainWidgets.filter(widget => !steps.some(step => step.id === widget.id)) : mainWidgets;
  const failedPayments = data?.transactions.filter(tx => tx.status === "failed") || [];

  const hasCustomPreferences =
    (prefs?.intentCorrectionsCount || 0) > 0 ||
    Object.keys(prefs?.widgetWeights || {}).length > 0;

  const renderWidgetContent = (widgetId) => {
    switch (widgetId) {
      case "hourly_sales_chart":
        return (
          <HourlySalesChart
            hourlySales={data.hourlySales}
            selectedHour={selectedHour}
            onSelectHour={setSelectedHour}
          />
        );
      case "payment_methods_chart":
        return <PaymentMethodsChart methodSplit={data.methodSplit} />;
      case "failed_transactions_list":
        return (
          <FailedTransactionsList
            transactions={guided ? failedPayments : data.transactions}
            selectedTxId={selectedTxId}
            onSelectTx={id => { setSelectedTxId(id); if (guided && nextStep) setWorkflowStep(nextStep.id); }}
            failureCodeFilter={failureCodeFilter}
            onClearFailureFilter={() => setFailureCodeFilter(null)}
          />
        );
      case "root_cause_panel":
        return (
          <RootCausePanel
            selectedTx={selectedTx}
            failureBreakdown={guided ? data.failureBreakdown.filter(group => failedPayments.some(tx => tx.failureCode === group.code)) : data.failureBreakdown}
            failureCodeFilter={failureCodeFilter}
            onFilterByCode={code => {
              setFailureCodeFilter(code);
              if (guided && steps.some(step => step.id === "failed_transactions_list")) setWorkflowStep("failed_transactions_list");
            }}
          />
        );
      case "related_events_timeline":
        if (guided) return <PaymentTrace transactions={failedPayments} selectedId={selectedTxId} onSelect={setSelectedTxId}/>;
        return <RelatedEventsTimeline selectedTx={selectedTx} />;
      case "resolution_workbench":
        return (
          <ResolutionWorkbench key={selectedTx?.id}
            selectedTx={selectedTx}
            onResolve={handleResolveTx}
            resolving={resolving}
          />
        );
      case "risk_alerts_feed":
        return (
          <RiskAlertsFeed
            transactions={data.transactions}
            selectedTxId={selectedTxId}
            onSelectTx={setSelectedTxId}
          />
        );
      case "recent_transactions_table":
        return (
          <RecentTransactionsTable
            transactions={data.transactions}
            selectedHour={selectedHour}
            onClearHour={() => setSelectedHour(null)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`app-root density-${layout?.density || "comfortable"} ${
        accessibility ? "theme-a11y" : ""
      } ${urgency === "critical" ? "urgency-critical" : ""}`}
    >
      <div className="app-container" ref={container}>
        <IntentBar
          query={query}
          onQueryChange={setQuery}
          onSubmitQuery={handleSubmitQuery}
          urgency={urgency}
          onToggleUrgency={handleToggleUrgency}
          accessibility={accessibility}
          onToggleAccessibility={handleToggleAccessibility}
          activeIntent={intentResult?.intent}
          kpis={data?.kpis}
          onOpenInspector={() => setInspectorOpen(true)}
          loading={loading}
        />

        {incidentReceipt && <div className="incident-receipt" role="status"><strong>Test payment received</strong>
          <span>{incidentReceipt} ? $84.50 ? Gateway timeout</span><span>Saved to your investigation queue</span></div>}
        {error && <div className="error-banner">{error}</div>}

        <AdaptationBanner
          intentResult={intentResult}
          intentCatalog={morphState?.intentCatalog || []}
          layout={layout}
          onCorrectIntent={handleCorrectIntent}
          onResetPreferences={handleResetPreferences}
          hasCustomPreferences={hasCustomPreferences}
        />

        <PipelineNavigation
          steps={steps}
          activeStepId={guided ? activeStep?.id : highlightedWidgetId}
          onSelectStep={guided ? setWorkflowStep : handleSelectStep}
        />

        {data && intentResult?.intent === "risk_compliance" && (
          <PaymentTrace transactions={data.transactions.filter(tx => intentResult.intent === "risk_compliance" ? tx.status === "flagged" : ["failed","flagged"].includes(tx.status))}
            selectedId={selectedTxId} onSelect={setSelectedTxId}/>
        )}

        {activeStep && (
          <section className="guided-investigation" aria-label="Current investigation step">
            <WidgetCard key={activeStep.id} widget={visibleWidgets.find(widget => widget.id === activeStep.id)}
              onPin={handlePinWidget} onHide={handleHideWidget}>
              <p className="workflow-context" role="status">Step {activeIndex + 1} of {steps.length}
                {activeStep.id !== "failed_transactions_list" && selectedTx && " ? " + selectedTx.id + " ? " + selectedTx.customerName}</p>
              {renderWidgetContent(activeStep.id)}
              <div className="workflow-actions">
                {activeIndex > 0 && <button className="action-btn" onClick={() => setWorkflowStep(steps[activeIndex - 1].id)}>Previous step</button>}
                {nextStep && <button className="action-btn primary" onClick={() => setWorkflowStep(nextStep.id)}>Continue to {nextStep.label}</button>}
                {!nextStep && activeIndex > 0 && <button className="action-btn" onClick={() => setWorkflowStep(steps[0].id)}>Review another payment</button>}
              </div>
            </WidgetCard>
          </section>
        )}

        {data && kpiWidgets.length > 0 && (
          <section className={`kpi-grid cols-${Math.min(kpiWidgets.length, layout?.columns || 4)}`}>
            {kpiWidgets.map((w) => (
              <KpiCard key={w.id} widgetId={w.id} kpis={data.kpis} />
            ))}
          </section>
        )}

        {data && (
          <main className={`adaptive-grid cols-${layout?.columns || 4} mode-${layout?.layoutMode}`}>
            {otherPanels.map((widget) => (
              <WidgetCard
                key={widget.id}
                widget={widget}
                isHighlighted={highlightedWidgetId === widget.id}
                onPin={handlePinWidget}
                onHide={handleHideWidget}
              >
                {renderWidgetContent(widget.id)}
              </WidgetCard>
            ))}
          </main>
        )}

        {collapsedWidgets.length > 0 && (
          <footer className="collapsed-tray">
            <span className="muted-text small">
              More panels for this task ({collapsedWidgets.length})
            </span>
            <div className="collapsed-chips">
              {collapsedWidgets.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className="collapsed-chip"
                  onClick={() => handlePinWidget(w.id)}
                  title="Click to boost & bring this widget back"
                >
                  + {w.title}
                </button>
              ))}
            </div>
          </footer>
        )}
      </div>

      <EngineInspectorModal
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        intentResult={intentResult}
        layout={layout}
      />
    </div>
  );
}
