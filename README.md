# ELD Trip Planner

A full-stack app (Django + React) that takes trip details as inputs and outputs an HOS-compliant route with ELD daily log sheets.

## Features

- **Route planning** — enter current location, pickup, dropoff, and cycle hours used
- **Interactive map** — displays the route with markers for every stop (fuel, break, rest, pickup, dropoff)
- **ELD daily log sheets** — canvas-drawn logs matching the official FMCSA format, one per 24-hour period
- **HOS compliance** — implements FMCSA regulations for property-carrying drivers on a 70hr/8-day cycle

### HOS Rules

| Rule | Value |
|------|-------|
| Driving limit | 11 hours |
| Driving window | 14 hours |
| Mandatory break | 30 min after 8 hrs cumulative driving |
| Required rest | 10 consecutive hours off-duty |
| Cycle limit | 70 hours / 8 days |
| Cycle restart | 34 consecutive hours off-duty |
| Fuel stops | Every 1,000 miles |
| Pickup / Dropoff | 1 hour each (on-duty, not driving) |

Assumes property-carrying driver, no adverse driving conditions.

## Quickstart (fresh laptop, zero to running)

> Copy-paste these commands in order on a brand-new machine. The whole setup takes about 5 minutes.

### 1 — Install prerequisites

You need **Python 3.10+**, **Node.js 18+**, **npm**, and **git**. Pick your OS:

<details>
<summary><strong>macOS</strong></summary>

```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Python, Node, and git
brew install python node git
```
</details>

<details>
<summary><strong>Windows</strong></summary>

Download and install these (use the default settings for all):
1. **Python** — https://www.python.org/downloads/ (check "Add to PATH" during install)
2. **Node.js** — https://nodejs.org/ (LTS version)
3. **Git** — https://git-scm.com/download/win

Then open **Git Bash** or **PowerShell** for the remaining steps.
</details>

<details>
<summary><strong>Ubuntu / Debian Linux</strong></summary>

```bash
sudo apt update
sudo apt install -y python3 python3-venv python3-pip nodejs npm git
```
</details>

Verify everything is installed:

```bash
python3 --version   # should print 3.10 or higher
node --version      # should print v18 or higher
npm --version
git --version
```

### 2 — Clone and enter the repo

```bash
git clone <repo-url>
cd eld-trip-planner
```

### 3 — Start the backend (Terminal 1)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver 8000
```

Leave this terminal running. You should see `Starting development server at http://127.0.0.1:8000/`.

### 4 — Start the frontend (Terminal 2)

Open a **new** terminal window, then:

```bash
cd eld-trip-planner/frontend
npm install
npm run dev
```

Leave this terminal running. You should see `Local: http://localhost:5173/`.

### 5 — Open the app

Go to **http://localhost:5173** in your browser.

1. Click one of the **Quick fill** buttons (e.g. "Short: Chicago to Indianapolis") or type your own locations.
2. Click **Plan Trip**.
3. Wait 10–30 seconds (geocoding + routing calls to free APIs).
4. Scroll down to see the **route map**, **stops timeline**, and **daily ELD log sheets**.

### Stopping the servers

Press `Ctrl+C` in each terminal to stop the backend and frontend.

### Starting again later

```bash
# Terminal 1 — backend
cd eld-trip-planner/backend
source venv/bin/activate
python manage.py runserver 8000

# Terminal 2 — frontend
cd eld-trip-planner/frontend
npm run dev
```

No need to reinstall dependencies — they're already in `venv/` and `node_modules/`.

---

## Project Structure

```
eld-trip-planner/
├── backend/
│   ├── config/             # Django settings, root URL conf
│   ├── trips/
│   │   ├── hos_engine.py   # HOS calculation engine (core logic)
│   │   ├── views.py        # REST API endpoint
│   │   └── urls.py
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   └── components/
    │       ├── TripForm.jsx        # Input form
    │       ├── RouteMap.jsx        # Leaflet map
    │       ├── DailyLogSheet.jsx   # Canvas-drawn ELD log
    │       ├── StopsList.jsx       # Stops timeline
    │       └── TripSummary.jsx     # Trip stats
    ├── package.json
    └── vite.config.js
```

## API

### `POST /api/trip/plan`

**Request body:**

```json
{
  "current_location": "Chicago, IL",
  "pickup_location": "Joliet, IL",
  "dropoff_location": "Indianapolis, IN",
  "current_cycle_used": 10
}
```

**Response** includes `route` (coordinates + legs), `stops`, `daily_logs` (with per-day events and totals), and a `summary`.

### `GET /api/health`

Returns `{"status": "ok"}`.

## External Services (all free, no API keys)

| Service | Used for |
|---------|----------|
| [OSRM](http://project-osrm.org/) | Driving route + distance |
| [Nominatim](https://nominatim.openstreetmap.org/) | Geocoding addresses |
| [OpenStreetMap](https://www.openstreetmap.org/) | Map tiles |

## Deployment

### Frontend (Vercel)

```bash
cd frontend
npm run build   # outputs to dist/
```

Set the environment variable `VITE_API_URL` to your deployed backend URL before building (e.g. `https://your-backend.onrender.com`).

### Backend (Render / Railway)

Set these environment variables on your hosting platform:

| Variable | Example |
|----------|---------|
| `DJANGO_SECRET_KEY` | a long random string |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `your-backend.onrender.com` |
| `CORS_ALLOWED_ORIGINS` | `https://your-frontend.vercel.app` |

The included `Procfile` runs gunicorn for production.
