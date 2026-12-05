# WebMorph (SNH-WD-02) — Intent-Adaptive Payments Operations

A full-stack adaptive web platform whose information hierarchy, layout mode, navigation pipeline, density, and controls dynamically reconfigure around the user's current intent, device, urgency, accessibility needs, and learned feedback.

## Project Structure

```text
spectov/
├── backend/
│   ├── package.json
│   └── src/
│       ├── server.js                  # Express API server (port 5058)
│       ├── data/
│       │   ├── mockPayments.js        # 20 realistic payment transactions + event traces
│       │   └── preferencesStore.js    # Account-specific feedback, pins and resolutions in SQLite
│       ├── engine/
│       │   ├── intentDetector.js      # Weighted intent scoring + learned corrections
│       │   └── layoutEngine.js        # Dynamic layout schema & widget priority scoring
│       └── routes/
│           └── api.js                 # /api/morph, /api/feedback, /api/transactions/:id/resolve
└── frontend/
    ├── package.json
    ├── vite.config.js                 # Proxies /api -> localhost:5058
    └── src/
        ├── App.jsx                    # Adaptive layout orchestrator
        ├── styles.css                 # Responsive, density-aware & High-Contrast A11y themes
        ├── api/webmorphApi.js
        ├── components/                # IntentBar, AdaptationBanner, PipelineNavigation, WidgetCard, Inspector
        └── widgets/                   # 12 modular dashboard widgets
```

## Accounts and saved preferences

Use Node.js 22.13 or newer. Choose **Create an account** on your first visit. Sessions last eight hours and signing out revokes the current session. Each account starts with a fresh dashboard. The old shared preferences file is preserved separately. The SQLite database in `backend/local-data/` stores accounts, sessions and preferences. Keep this folder private. Use HTTPS with NODE_ENV=production for deployment.

## Running Locally

### 1. Start the Backend
```bash
cd backend
npm install
npm start
```
Runs on `http://localhost:5058`.

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5175`.
