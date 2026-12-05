import React, { useRef, useState } from "react";
import { Clock3, CheckCircle2, Mail, ShieldAlert, RefreshCw } from "lucide-react";

const actions = [
  {id:"retry", label:"Record retry", icon:RefreshCw},
  {id:"notify", label:"Log customer follow-up", icon:Mail},
  {id:"escalate", label:"Escalate to gateway", icon:ShieldAlert},
  {id:"release", label:"Mark case resolved", icon:CheckCircle2}
];
const statusNames = {unresolved:"Open",retried:"Retry recorded",customer_notified:"Customer follow-up logged",
  escalated:"Escalated to gateway",resolved:"Resolved",refunded:"Refund recorded"};

export function ResolutionWorkbench({ selectedTx, onResolve, resolving }) {
  const [note,setNote] = useState("");
  const [feedback,setFeedback] = useState("");
  const pending = useRef(null);
  if (!selectedTx) return <p className="empty-state">Select a payment to review its case.</p>;
  const history = selectedTx.actionHistory || [];
  async function save(action) {
    if (resolving) return;
    setFeedback("");
    if (pending.current?.action !== action || pending.current?.note !== note) {
      pending.current = {action,note,id:crypto.randomUUID()};
    }
    try {
      await onResolve(selectedTx.id,action,note,pending.current.id);
      pending.current = null;
      setNote("");
      setFeedback("Action saved to case history.");
    } catch (error) { setFeedback(error.message); }
  }
  return <div className="case-workbench">
    <div className="case-editor">
      <div className="resolution-target"><strong>{selectedTx.id}</strong><span className="status-pill">{statusNames[selectedTx.resolutionStatus] || "Open"}</span></div>
      <label>Investigation note<textarea maxLength={1000} value={note} rows={3} placeholder="What did you find? What happens next?" onChange={event => setNote(event.target.value)}/></label>
      <div className="resolution-actions">{actions.map(({id,label,icon:Icon}) => <button key={id} className={"action-btn " + (id === "release" ? "success" : "")} disabled={resolving} onClick={() => save(id)}><Icon size={15}/>{label}</button>)}</div>
      <small>Actions are recorded in this demo workspace.</small>
      <p role="status">{feedback}</p>
    </div>
    <section className="case-history"><h3><Clock3 size={18}/> Case history <span>{history.length}</span></h3>
      {history.length ? <ol>{[...history].reverse().map((entry,index) => <li key={index}><strong>{statusNames[entry.status] || entry.status}</strong>
        <time dateTime={entry.recordedAt}>{new Date(entry.recordedAt).toLocaleString()}</time>{entry.note && <p>{entry.note}</p>}</li>)}</ol> :
        <p>Your first saved action will appear here.</p>}</section>
  </div>;
}
