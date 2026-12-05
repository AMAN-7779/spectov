import express from "express";
import { randomUUID } from "node:crypto";
import { readLedger, recordAction, createDemoIncident } from "../data/paymentLedger.js";
import { readPreferences, writePreferences, recordInteraction } from "../data/preferencesStore.js";
import { detectIntent, getIntentCatalog } from "../engine/intentDetector.js";
import { computeAdaptiveLayout, isDashboardWidget } from "../engine/layoutEngine.js";

const router = express.Router();

function buildPaymentsDataset(accountId, urgency) {
  const transactions = readLedger(accountId);
  const succeeded = transactions.filter((t) => t.status === "succeeded");
  const failed = transactions.filter((t) => t.status === "failed");
  const flagged = transactions.filter((t) => t.status === "flagged");

  const totalRevenue = succeeded.reduce((sum, t) => sum + t.amount, 0);
  const avgTicket = succeeded.length ? totalRevenue / succeeded.length : 0;
  const successRate = transactions.length
    ? (succeeded.length / transactions.length) * 100
    : 0;

  // Hourly sales aggregation (09:00 to 18:00)
  const hours = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"];
  const hourlySales = [...new Set([...hours, ...transactions.map(tx => tx.hour)])].sort().map((hour) => {
    const inHour = transactions.filter((t) => t.hour === hour);
    const revenue = inHour
      .filter((t) => t.status === "succeeded")
      .reduce((s, t) => s + t.amount, 0);
    const failedCount = inHour.filter((t) => t.status === "failed").length;
    return {
      hour,
      revenue: Number(revenue.toFixed(2)),
      totalCount: inHour.length,
      failedCount
    };
  });

  // Payment method split
  const methodMap = {};
  for (const t of transactions) {
    if (!methodMap[t.method]) {
      methodMap[t.method] = { method: t.method, count: 0, volume: 0, failed: 0 };
    }
    methodMap[t.method].count += 1;
    methodMap[t.method].volume += t.status === "succeeded" ? t.amount : 0;
    if (t.status === "failed") methodMap[t.method].failed += 1;
  }

  // Failure root cause summary
  const failureMap = {};
  for (const t of [...failed, ...flagged]) {
    const code = t.failureCode || "UNKNOWN";
    if (!failureMap[code]) {
      failureMap[code] = { code, count: 0, totalAmount: 0, gateways: new Set() };
    }
    failureMap[code].count += 1;
    failureMap[code].totalAmount += t.amount;
    failureMap[code].gateways.add(t.gateway);
  }
  const failureBreakdown = Object.values(failureMap).map((f) => ({
    code: f.code,
    count: f.count,
    totalAmount: Number(f.totalAmount.toFixed(2)),
    gateways: Array.from(f.gateways)
  }));

  return {
    kpis: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      successRate: Number(successRate.toFixed(1)),
      failedCount: failed.length,
      flaggedCount: flagged.length,
      avgTicket: Number(avgTicket.toFixed(2)),
      totalTransactions: transactions.length,
      urgencyStatus: urgency
    },
    hourlySales,
    methodSplit: Object.values(methodMap),
    failureBreakdown,
    transactions
  };
}

const validIntent = value => getIntentCatalog().some(item => item.id === value);

router.post("/morph", (req, res) => {
  const {
    query = "",
    intentOverride = null,
    device = "desktop",
    viewportWidth = 1280,
    urgency = "normal",
    accessibility = false
  } = req.body || {};

  if (typeof query !== "string" || query.length > 1000 || (intentOverride && !validIntent(intentOverride))) return res.status(400).json({error: "Choose a valid dashboard goal."});
  let preferences = readPreferences(req.account.id);
  const intentResult = detectIntent({ query, intentOverride, urgency, preferences });

  if (query.trim() || intentOverride) {
    preferences = recordInteraction(req.account.id, {
      query: query.trim() || `(override: ${intentResult.label})`,
      intent: intentResult.intent,
      device,
      urgency
    });
  }

  const layout = computeAdaptiveLayout({
    intent: intentResult.intent,
    device,
    viewportWidth,
    urgency,
    accessibility,
    preferences
  });

  const data = buildPaymentsDataset(req.account.id, urgency);

  res.json({
    intentResult,
    intentCatalog: getIntentCatalog(),
    layout,
    data,
    preferences: {
      widgetWeights: preferences.widgetWeights,
      intentCorrectionsCount: preferences.intentCorrections.length,
      recentHistory: preferences.interactionHistory.slice(0, 6)
    }
  });
});

router.post("/feedback", (req, res) => {
  const { type, query = "", fromIntent, toIntent, widgetId } = req.body || {};
  const store = readPreferences(req.account.id);

  if (typeof query !== "string" || query.length > 1000 || (fromIntent && !validIntent(fromIntent)) || (toIntent && !validIntent(toIntent)) || (widgetId && !isDashboardWidget(widgetId))) return res.status(400).json({error: "Unknown dashboard preference."});
  if (type === "intent_correction" && query.trim() && toIntent) {
    const normalized = query.trim().toLowerCase();
    store.intentCorrections = store.intentCorrections.filter(
      (c) => c.query.toLowerCase() !== normalized
    );
    store.intentCorrections.unshift({
      query: query.trim(),
      fromIntent,
      toIntent,
      timestamp: new Date().toISOString()
    });
    store.intentCorrections = store.intentCorrections.slice(0, 20);
  } else if (type === "widget_pin" && fromIntent && widgetId) {
    if (!store.widgetWeights[fromIntent]) store.widgetWeights[fromIntent] = {};
    store.widgetWeights[fromIntent][widgetId] = Math.min(
      40,
      Math.max(0, store.widgetWeights[fromIntent][widgetId] || 0) + 25
    );
  } else if (type === "widget_hide" && fromIntent && widgetId) {
    if (!store.widgetWeights[fromIntent]) store.widgetWeights[fromIntent] = {};
    store.widgetWeights[fromIntent][widgetId] = -50;
  } else if (type === "widget_reset") {
    store.widgetWeights = {};
    store.intentCorrections = [];
  }

  const updated = writePreferences(req.account.id, store);
  res.json({ ok: true, preferences: updated });
});

router.post("/incidents", (req, res) => {
  const { requestId } = req.body || {};
  if (typeof requestId !== "string" || !/^[a-f0-9]{12}$/i.test(requestId)) return res.status(400).json({error:"Invalid incident reference."});
  const id = createDemoIncident(req.account.id,requestId);
  if (!id) return res.status(409).json({error:"Reference already in use. Try again."});
  res.status(201).json({id});
});

router.post("/transactions/:id/resolve", (req, res) => {
  const {action, note = "", requestId = randomUUID()} = req.body || {};
  const statuses = {retry:"retried",refund:"refunded",escalate:"escalated",notify:"customer_notified",release:"resolved"};
  if (!Object.hasOwn(statuses,action) || typeof note !== "string" || note.length > 1000 ||
      typeof requestId !== "string" || !/^[a-zA-Z0-9-]{1,64}$/.test(requestId)) {
    return res.status(400).json({error:"Choose a valid action and a note of up to 1,000 characters."});
  }
  if (!recordAction(req.account.id,req.params.id,statuses[action],note.trim(),requestId)) {
    return res.status(404).json({error:"Payment not found."});
  }
  res.json({ok:true,id:req.params.id,resolutionStatus:statuses[action],note:note.trim()});
});

export default router;
