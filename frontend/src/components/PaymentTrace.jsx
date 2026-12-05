import React, { useEffect, useState } from "react";
import { Activity, CircleCheck, CircleAlert, CreditCard, Play, Pause, ShieldCheck } from "lucide-react";

const eventLabels = { info: "Gateway update", warning: "Warning", error: "Gateway error", success: "Confirmed" };

function EventPlayer({ payment }) {
  const events = payment.relatedEvents || [];
  const [index, setIndex] = useState(Math.max(0, events.length - 1));
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (index + 1 < events.length) setIndex(index + 1);
      else setPlaying(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, [playing, index, events.length]);

  const event = events[index];
  return <div className="trace-columns">
    <div className="trace-stages">
      <h3>Gateway events</h3>
      {events.map((entry, position) => <button key={position} aria-pressed={index === position}
        onClick={() => {setPlaying(false); setIndex(position);}}>
        {entry.type === "error" ? <CircleAlert size={16}/> : <Activity size={16}/>}
        <span>{eventLabels[entry.type] || "Update"}<small>{entry.time}</small></span>
      </button>)}
      {!events.length && <p>No gateway events recorded.</p>}
    </div>
    <article className="trace-receipt">
      <div className="receipt-head"><CreditCard size={22}/><span>Payment details</span></div>
      <h3>{new Intl.NumberFormat("en-US",{style:"currency",currency:payment.currency || "USD"}).format(payment.amount)}</h3>
      <p>{payment.customerName}</p>
      <dl><dt>Payment ID</dt><dd>{payment.id}</dd><dt>Method</dt><dd>{payment.method}{payment.last4 && " ••" + payment.last4}</dd><dt>Gateway</dt><dd>{payment.gateway}</dd></dl>
    </article>
    <section className="trace-result">
      <h3><ShieldCheck size={17}/> Payment outcome</h3>
      <strong className="trace-outcome">{payment.status}</strong>
      <p>{payment.failureReason || "The payment was completed."}</p>
      {event && <div key={index} className="trace-event" aria-live={playing ? "off" : "polite"}><small>{event.time}</small><p>{event.message}</p></div>}
      {events.length > 1 && <button className="trace-replay" onClick={() => {if (!playing) setIndex(0);setPlaying(!playing);}}>
        {playing ? <Pause size={14}/> : <Play size={14}/>} {playing ? "Pause replay" : "Replay events"}</button>}
    </section>
  </div>;
}

export function PaymentTrace({ transactions, selectedId, onSelect, sample = false }) {
  const available = transactions.filter(tx => tx.relatedEvents?.length);
  const payment = available.find(tx => tx.id === selectedId) || available[0];
  if (!payment) return null;
  return <section className="payment-trace" aria-label="Payment trace">
    <header className="trace-title"><div><span className="trace-kicker">{sample ? "Interactive sample" : "Payment investigation"}</span><h2>Payment trace</h2></div>
      {available.length > 1 ? <label>Inspect payment<select value={payment.id} onChange={e => onSelect(e.target.value)}>
        {available.map(tx => <option key={tx.id} value={tx.id}>{tx.id} · {tx.customerName}</option>)}</select></label> : <CircleCheck size={22}/>}
    </header>
    <EventPlayer key={payment.id} payment={payment}/>
  </section>;
}

// Public illustrative record. Account data is loaded only inside the signed-in workspace.
export const samplePayment = {
  id: "DEMO-104", customerName: "Sample customer", amount: 84.50, currency: "USD", method: "Card", last4: "0248",
  gateway: "Demo gateway", status: "Failed", failureReason: "The bank did not confirm the payment before the request expired.",
  relatedEvents: [
    { time: "14:02:00", type: "info", message: "Authorization request sent to the bank." },
    { time: "14:02:10", type: "warning", message: "The gateway is waiting for the bank to respond." },
    { time: "14:02:30", type: "error", message: "Authorization timed out. No funds were captured." }
  ]
};
