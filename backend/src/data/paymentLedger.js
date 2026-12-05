import { randomUUID } from "node:crypto";
import { database } from "./accountDatabase.js";
import { BASE_TRANSACTIONS } from "./mockPayments.js";

database.exec(`
 CREATE TABLE IF NOT EXISTS payments (
   id TEXT PRIMARY KEY, owner TEXT REFERENCES accounts(id), amount_cents INTEGER NOT NULL,
   currency TEXT NOT NULL, gateway TEXT NOT NULL, status TEXT NOT NULL, details TEXT NOT NULL
 );
 CREATE TABLE IF NOT EXISTS gateway_events (
   payment_id TEXT REFERENCES payments(id), position INTEGER, time TEXT, type TEXT, message TEXT,
   PRIMARY KEY(payment_id,position)
 );
 CREATE TABLE IF NOT EXISTS case_actions (
   id INTEGER PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), payment_id TEXT NOT NULL REFERENCES payments(id),
   status TEXT NOT NULL, note TEXT NOT NULL, recorded_at TEXT NOT NULL, request_id TEXT NOT NULL, UNIQUE(account_id,request_id)
 );
 CREATE INDEX IF NOT EXISTS actions_by_account ON case_actions(account_id,id);
`);

function transaction(work) {
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function insertPayment(payment, owner) {
  const {id, amount, currency, gateway, status, relatedEvents = [], ...details} = payment;
  database.prepare("INSERT INTO payments VALUES (?,?,?,?,?,?,?)").run(id,owner,Math.round(amount*100),currency,gateway,status,JSON.stringify(details));
  const insertEvent = database.prepare("INSERT INTO gateway_events VALUES (?,?,?,?,?)");
  relatedEvents.forEach((event,index) => insertEvent.run(id,index,event.time,event.type,event.message));
}

const saveAction = database.prepare(`INSERT INTO case_actions(account_id,payment_id,status,note,recorded_at,request_id)
 VALUES (?,?,?,?,?,?) ON CONFLICT(account_id,request_id) DO NOTHING`);

// Existing installations retain their payment notes when upgrading to the ledger.
transaction(() => {
  if (database.prepare("SELECT 1 FROM configuration WHERE name='payment_ledger_v1'").get()) return;
  for (const payment of BASE_TRANSACTIONS) insertPayment(payment,null);
  for (const row of database.prepare("SELECT * FROM preferences").all()) {
    for (const [id,action] of Object.entries(JSON.parse(row.content).txResolutions || {})) {
      if (BASE_TRANSACTIONS.some(tx => tx.id === id)) saveAction.run(row.account_id,id,action.resolutionStatus,
        action.note || "",action.updatedAt || new Date().toISOString(),"import-" + id);
    }
  }
  database.prepare("INSERT INTO configuration VALUES ('payment_ledger_v1','1')").run();
});

export function readLedger(accountId) {
  const rows = database.prepare("SELECT * FROM payments WHERE owner IS NULL OR owner=? ORDER BY (owner IS NULL), CASE WHEN owner IS NOT NULL THEN rowid END DESC, rowid").all(accountId);
  const records = new Map(rows.map(row => [row.id,{...JSON.parse(row.details),id:row.id,amount:row.amount_cents/100,
    currency:row.currency,gateway:row.gateway,status:row.status,relatedEvents:[],actionHistory:[]}]));
  const events = database.prepare(`SELECT e.* FROM gateway_events e JOIN payments p ON p.id=e.payment_id
    WHERE p.owner IS NULL OR p.owner=? ORDER BY e.payment_id,e.position`).all(accountId);
  for (const event of events) records.get(event.payment_id).relatedEvents.push({time:event.time,type:event.type,message:event.message});
  for (const action of database.prepare("SELECT * FROM case_actions WHERE account_id=? ORDER BY id").all(accountId)) {
    const payment = records.get(action.payment_id);
    payment.actionHistory.push({status:action.status,note:action.note,recordedAt:action.recorded_at});
    Object.assign(payment,{resolutionStatus:action.status,resolutionNote:action.note,updatedAt:action.recorded_at});
  }
  return [...records.values()];
}

export function recordAction(accountId,id,status,note,requestId) {
  if (!database.prepare("SELECT 1 FROM payments WHERE id=? AND (owner IS NULL OR owner=?)").get(id,accountId)) return false;
  saveAction.run(accountId,id,status,note,new Date().toISOString(),requestId);
  return true;
}

export function createDemoIncident(accountId,requestId) {
  const id = "TX-" + requestId.toUpperCase();
  return transaction(() => {
    const existing = database.prepare("SELECT owner FROM payments WHERE id=?").get(id);
    if (existing) return existing.owner === accountId ? id : null;
    const end = Date.now();
    const clock = ms => new Date(ms).toLocaleTimeString("en-GB",{hour12:false});
    insertPayment({id,orderId:"ORD-"+randomUUID().slice(0,8).toUpperCase(),customerName:"Demo checkout",amount:84.50,
      currency:"USD",method:"Card",cardNetwork:"Visa",last4:"0248",status:"failed",hour:clock(end).slice(0,2)+":00",
      timestamp:clock(end),gateway:"Demo gateway",country:"US",riskScore:18,resolutionStatus:"unresolved",
      failureCode:"GATEWAY_TIMEOUT",failureReason:"The bank did not respond before the authorization deadline.",
      relatedEvents:[
        {time:clock(end-15000),type:"info",message:"Authorization sent to the simulated bank."},
        {time:clock(end-5000),type:"warning",message:"Bank response pending after 10 seconds."},
        {time:clock(end),type:"error",message:"Gateway timed out. No funds were captured."}
      ]},accountId);
    return id;
  });
}
