# Tracking Report Generator — Project Notes

## What the App Does

Generates a downloadable CSV report of container tracking records from the Shipwaves MongoDB database, filtered by **company name** and **date range**. The output matches the format of `tracking_march_2026.csv`.

---

## Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** | UI framework |
| **Vite 5** | Dev server + build tool (fast HMR) |
| **Vanilla CSS-in-JS** | Inline styles, no CSS framework |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js 22** | Runtime |
| **Express 4** | HTTP server / REST API |
| **MongoDB Node Driver 6** | Database queries (no Mongoose) |
| **dotenv** | Environment config (`.env` file) |

### Database
| Technology | Purpose |
|---|---|
| **MongoDB** | `shipwaves-api` database |
| **`companies` collection** | Lookup company by name → get `_id` |
| **`trackinginsights` collection** | Tracking records, linked via `shipperCompany` field |

### Dev Tools
| Tool | Purpose |
|---|---|
| **concurrently** | Runs backend + frontend together with `npm run dev` |

---

## How It's Built

### Architecture

```
Browser (React)
    │
    │  POST /api/report  { companyName, startDate, endDate }
    │  GET  /api/companies
    ▼
Express Server (port 3001)
    │
    ├── companies collection  →  find company by name  →  get ObjectId
    │
    └── trackinginsights collection  →  filter by shipperCompany + date range
            │
            └── expand containers array  →  one row per container
                    │
                    ▼
             JSON response → React renders table preview + Download CSV
```

### Key Data Relationships

```
companies._id
    ▲
    └── trackinginsights.shipperCompany  (ObjectId reference)
            ├── recordId
            ├── subscriptionId
            ├── subscriptionKey  (BL/booking number)
            ├── created          (date used for filtering)
            ├── status
            ├── active           (→ lifeCycleStatus)
            └── containers[]
                    └── containerNum  (one row per container in CSV)
```

### API Endpoints

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/companies` | Returns sorted list of all companies that have tracking data |
| `POST` | `/api/report` | Accepts `{ companyName, startDate, endDate }`, returns rows |
| `GET` | `/api/health` | Health check |

### Frontend Flow

1. On load → fetches `/api/companies` → populates searchable dropdown
2. User types to filter → selects company → picks date range
3. Click **Generate Report** → POST to `/api/report`
4. Table preview shows first 100 rows
5. Click **Download CSV** → builds CSV in browser memory → triggers download

---

## Project File Structure

```
tracking-report-app/
├── server.js           ← Express backend + MongoDB queries
├── src/
│   ├── App.jsx         ← All UI: form, dropdown, table, CSV download
│   └── main.jsx        ← React entry point
├── index.html          ← Vite HTML template
├── vite.config.js      ← Proxy /api → localhost:3001
├── .env                ← MONGO_URI, DB_NAME, PORT
├── NOTES.md            ← This file
└── package.json        ← Scripts: dev, server, build
```

---

## Running the App

### Prerequisites
- Node.js 18+
- MongoDB running locally on port 27017

### Setup
```bash
cd tracking-report-app
npm install
```

### Development
```bash
npm run dev
```
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### Environment Variables (`.env`)
```
MONGO_URI=mongodb://localhost:27017
DB_NAME=shipwaves-api
TRACKING_COLLECTION=trackinginsights
PORT=3001
```

---

## CSV Output Format

The generated CSV matches the Shipwaves tracking report format:

| Column | Source Field |
|---|---|
| Record ID | `trackinginsights.recordId` |
| Shipment Created | `trackinginsights.created` |
| Subscription ID | `trackinginsights.subscriptionId` |
| Subscription Key | `trackinginsights.subscriptionKey` |
| Container | `trackinginsights.containers[].containerNum` |
| Status | `trackinginsights.status` |
| Life Cycle Status | `trackinginsights.active` (true → "active", false → "lifecycle completed") |

> One row is generated per container. A single tracking record with 3 containers produces 3 CSV rows.

---

## Companies with Tracking Data (Top by Record Count)

| Company | Records | Date Range |
|---|---|---|
| KRAFT HEINZ | ~12,440 | 2019 – 2025 |
| Welspun Ltd. | ~3,822 | — |
| Sterlite Technologies | ~3,426 | — |
| Shalina Laboratories Private Limited | ~3,034 | — |
| JAYANTI HERBS & SPICES | ~1,722 | — |
| Mukka Proteins Limited | ~583 | — |

---

## Potential Improvements

### 1. Performance
- **Add MongoDB index** for faster queries:
  ```js
  db.trackinginsights.createIndex({ shipperCompany: 1, created: 1 })
  ```
- **Server-side pagination** — for large result sets, add `?page=1&limit=500` instead of loading all rows at once
- **Stream CSV** — pipe MongoDB cursor directly to HTTP response instead of loading everything into memory

### 2. UX / Features
- **Loading progress bar** — show progress for large queries
- **Column selector** — let user choose which columns to include in the CSV
- **Excel export** — add `.xlsx` export using the `exceljs` package
- **Date presets** — quick buttons: "Last 30 days", "This month", "Last quarter"
- **Record count preview** — run a fast `countDocuments` before full fetch
- **Multi-company select** — allow selecting more than one company at once

### 3. Developer Experience
- **Add nodemon** so the backend auto-restarts on file changes:
  ```bash
  npm install -D nodemon
  ```
  Then in `package.json`:
  ```json
  "server": "nodemon server.js"
  ```
- **Add `.gitignore`** — exclude `node_modules/` and `.env`
- **Validate date inputs** — ensure start date is before end date on the frontend

### 4. Production Readiness
- **Authentication** — add login or API key check before allowing report generation
- **Rate limiting** — use `express-rate-limit` to prevent abuse
- **Serve React build from Express** — run `npm run build`, then serve `dist/` from Express so only one process is needed
- **HTTPS** — add SSL/TLS when deploying to a server
- **Environment validation** — fail fast on startup if required env vars are missing
