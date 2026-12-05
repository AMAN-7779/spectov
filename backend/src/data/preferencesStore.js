import { database } from "./accountDatabase.js";

export function readPreferences(accountId) {
  const row = database.prepare("SELECT content FROM preferences WHERE account_id=?").get(accountId);
  return row ? JSON.parse(row.content) : { intentCorrections: [], widgetWeights: {}, interactionHistory: [], txResolutions: {} };
}

export function writePreferences(accountId, store) {
  database.prepare("INSERT INTO preferences VALUES (?, ?) ON CONFLICT(account_id) DO UPDATE SET content=excluded.content")
    .run(accountId, JSON.stringify(store));
  return store;
}

export function recordInteraction(accountId, entry) {
  const store = readPreferences(accountId);
  store.interactionHistory.unshift({ ...entry, timestamp: new Date().toISOString() });
  store.interactionHistory = store.interactionHistory.slice(0, 25);
  return writePreferences(accountId, store);
}
