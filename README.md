# WebMorph

**A payments dashboard that reorganizes around the task you’re trying to complete.**  
Built for the Spectov Hackathon · SNH-WD-02 · *Interfaces That Reconfigure Around User Intent*

Ask **“How are sales today?”** and WebMorph brings hourly revenue and payment methods into view. Ask **“Investigate today’s failed transactions”** on the same screen and the charts give way to a queue of failed payments. Select one and its transaction ID follows you through the investigation:

**Failed payments → Root cause → Related events → Resolution**

## See it in three minutes

1. **Explore a payment before signing in.** Select **Explore a sample payment** on the welcome screen. Replay the gateway events or select a timestamp to inspect what happened.
2. **Switch tasks.** Create an account and ask *“How are sales today?”* Select an hourly bar to filter the transactions. Then ask *“Investigate today’s failed transactions”* and watch the panels and navigation change.
3. **Create an incident.** Select **Simulate an incident**. WebMorph creates a failed $84.50 test payment with its own ID and three gateway events. Open the payment and follow the trace from the authorization request to the timeout.
4. **Leave a record.** In **Resolution**, add a note such as *“Bank authorization timed out. No funds were captured.”* Select **Escalate to gateway**. Refresh, reopen the same transaction, and check **Case history** for your timestamped action.

## How the dashboard adapts

| Your goal | What appears first | What you can do next |
| --- | --- | --- |
| Get an overview | Revenue, payment success rate, failures, and average order value | Explore charts, queues, or the transaction ledger |
| Understand sales | Hourly revenue and payment-method breakdown | Select an hour and inspect matching payments |
| Investigate a failure | Failed-payment queue | Select a case, inspect its cause, replay events, and record a resolution |
| Review risk | Flagged transactions and risk signals | Inspect the event trail and record a review decision |

The Express backend matches task phrases using weighted keywords and saved corrections. A layout engine ranks 12 available panels using the inferred task, screen space, urgency, and the user’s preferences. React renders the resulting panel order, navigation steps, controls, and display density. The app runs locally without an external AI service or API key.

Choose **Why this layout?** to see how a panel earned its priority. Use **Change task** to correct an interpretation, or pin and hide panels to personalize that task. Corrections and panel preferences belong to the signed-in account. High-contrast controls and reduced-motion support are available for the dashboard.

## Run locally

Install **Node.js 22.13 or newer** with npm. Node.js **24.13.1** was used during development. Open the repository root in VS Code and start each command block in a separate terminal.

**Terminal 1 — backend**

```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 — frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open the **Local** URL printed by Vite, normally [http://localhost:5175](http://localhost:5175). The frontend forwards API requests to Express on port **5058**. To check the backend directly, open its [health endpoint](http://localhost:5058/api/health). Keep both terminals open during the demo.

## What is stored

The payment traffic is simulated. On first startup, WebMorph imports **20 fictional transactions** into SQLite. Gateway names and event traces are sample data. Buttons such as **Record retry** and **Escalate to gateway** record decisions in the workspace. Gateway calls and customer notifications are simulated.

| SQLite table | Contents |
| --- | --- |
| `payments` | Seeded transactions and user-created demo incidents, with amounts stored in cents |
| `gateway_events` | Ordered, timestamped gateway messages for a payment |
| `case_actions` | The signed-in account’s case decisions, notes, and timestamps |

The database also stores accounts, sessions, and dashboard preferences. Authentication uses salted scrypt password hashes and eight-hour JWT sessions in HTTP-only cookies. Signing out revokes the session. The default database is `backend/local-data/workspace.sqlite`. Keep that directory out of version control.

## Code map

| Location | Responsibility |
| --- | --- |
| `frontend/src/App.jsx` | Coordinates the active task, selected payment, and investigation steps |
| `frontend/src/components/` | Sign-in, task input, layout explanation, and interactive payment trace |
| `frontend/src/widgets/` | Charts, payment queues, diagnostics, and resolution history |
| `backend/src/engine/` | Detects intent and computes the dashboard layout |
| `backend/src/routes/` | Handles authentication, dashboard requests, feedback, and case actions |
| `backend/src/data/paymentLedger.js` | Imports sample data and stores payments, events, and actions in SQLite |

## Production deployment

Deploy the app as **one Node.js web service with persistent storage**. In production, Express serves both the built React frontend and the API from the same origin. On Render, use these settings with the repository root as the working directory:

| Setting | Value |
| --- | --- |
| Build command | `npm ci --prefix backend && npm ci --include=dev --prefix frontend && npm run build --prefix frontend` |
| Start command | `node backend/src/server.js` |
| Environment | `NODE_ENV=production`, `NODE_VERSION=24.13.1`, `WEBMORPH_DATA_DIR=/var/data/webmorph` |
| Persistent disk mount | `/var/data` |
| Health check | `/api/health` |

Use HTTPS for secure production cookies. A fresh deployment creates its own accounts database and sample ledger. To verify persistence, create an incident, save a note, restart the service, and reopen the same payment.
