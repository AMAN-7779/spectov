import React, { useState } from "react";
import { Search } from "lucide-react";

export function RecentTransactionsTable({ transactions, selectedHour, onClearHour }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const needle = query.trim().toLowerCase();
  const rows = transactions.filter(tx => (!selectedHour || tx.hour === selectedHour)
    && (status === "all" || tx.status === status)
    && [tx.id, tx.customerName, tx.gateway, tx.method].some(value => value.toLowerCase().includes(needle)));
  return <div className="widget-body">
    <div className="ledger-tools">
      <label className="ledger-search"><Search size={15}/><input aria-label="Search payments" placeholder="Search ID, customer or gateway" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <select aria-label="Filter by payment status" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="all">All statuses</option><option value="succeeded">Succeeded</option><option value="failed">Failed</option><option value="flagged">Flagged</option>
      </select>
      {selectedHour && <button className="chip-btn active" onClick={onClearHour}>Clear {selectedHour} filter</button>}
    </div>
    <div className="table-wrap ledger-scroll"><table className="tx-table">
      <thead><tr>{["ID","Customer","Method","Gateway","Time","Status","Amount"].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(tx => <tr key={tx.id}><td className="mono">{tx.id}</td><td>{tx.customerName}</td>
        <td>{tx.method}{tx.last4 && " ••" + tx.last4}</td><td>{tx.gateway}</td><td>{tx.timestamp}</td>
        <td><span className={`status-pill ${tx.status}`}>{tx.status}</span></td><td>${tx.amount.toFixed(2)}</td></tr>)}</tbody>
    </table></div>
    <p className="ledger-count" role="status">{rows.length ? `${rows.length} of ${transactions.length} payments` : "No matching payments. Change your search or filters."}</p>
  </div>;
}
