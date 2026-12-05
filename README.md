# WebMorph

WebMorph is a payment dashboard built for the Spectov Hackathon (SNH-WD-02). A shop owner might ask two questions on the same day. “How are sales today?” needs a chart. “Why did this payment fail?” needs the story of one payment.

You can type either question into the dashboard. Ask about sales and you can click an hour to see its payments. Ask about failures and the dashboard shows the failed payments first. Pick one to see what went wrong, when it happened, and what you can do next.

## Try it

For a quick look, click **Explore a sample payment** on the sign-in page. You can replay the events without creating an account.

To try the full demo:

1. Sign in and click **Simulate an incident**. This creates a failed test payment for $84.50.
2. Select that payment. Under **Root Cause**, you’ll see that the bank took too long to reply.
3. Open **Related Events** and click **Replay events** to see how the request timed out.
4. Go to **Resolution**, write a short note, and click **Mark case resolved**. Refresh the page and open the same payment again. Your note will still be in **Case history**.

## Run it on your computer

Install Node.js 22.13 or newer. Open the project folder in VS Code, then open two terminals in that folder.

In the first terminal, start the backend:

```sh
cd backend
npm ci
npm run dev
```

In the second terminal, start the frontend:

```sh
cd frontend
npm ci
npm run dev
```

Keep both terminals open. Open the local link shown in the frontend terminal, usually [localhost:5175](http://localhost:5175). The backend runs on port 5058.

## How it works

The `frontend` folder contains the screens you see in the browser, built with React and Vite. The `backend` folder contains the Node.js and Express code that handles sign-in, reads payments, and chooses which panels to show.

WebMorph looks for words like “sales”, “failed”, or “risk” in your question. If it opens the wrong view, use **Change task**. It remembers your choice the next time you use that phrase. You can also pin or hide panels for each task.

The app starts with 20 fictional payments. All bank responses in the demo are simulated. SQLite saves the test payments you create, the actions you take, and the notes you write. You can find the database at `backend/local-data/workspace.sqlite`.

## Deploy on Render

Use one Node.js web service for the whole project. Leave the root directory blank so the build can find both folders.

- **Build command** — `npm ci --prefix backend && npm ci --include=dev --prefix frontend && npm run build --prefix frontend`
- **Start command** — `node backend/src/server.js`
- **Environment variables** — `NODE_ENV=production`, `NODE_VERSION=24.13.1`, and `WEBMORPH_DATA_DIR=/var/data/webmorph`
- **Persistent disk** — Mount it at `/var/data` so your database survives restarts.
- **Health check** — `/api/health`
