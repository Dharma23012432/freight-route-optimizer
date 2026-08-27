# Freight Route Optimizer

Multi-stop delivery route optimization tool. Given a depot + delivery stops, computes an
optimized visiting order using a nearest-neighbor algorithm and shows the distance/time
saved vs a naive (unordered) route. Built for UPS India Campus Hiring hackathon prep.

## Stack
- Backend: Node.js, Express, MongoDB (Mongoose)
- Frontend: React (Vite), Leaflet (OpenStreetMap — no API key needed for the map itself)
- Routing data: OpenRouteService (free tier) with automatic haversine-distance fallback
  if no API key is set or the request fails — so the app always works even offline.

## Setup

### Backend
```
cd backend
npm install
cp .env.example .env
# edit .env: set MONGODB_URI (Atlas or local) and ORS_API_KEY
node index.js
```
Runs on http://localhost:5000

### Frontend
```
cd frontend
npm install
npm run dev
```
Runs on http://localhost:5173 (Vite default)

## How to demo
1. Add a depot (check "This is the depot") + 3-5 delivery stops (use real lat/lng —
   Google Maps: right-click a location → coordinates shown at top)
2. Click "Optimize Route"
3. Map draws the optimized path; sidebar shows optimized vs naive distance and % saved

## API Endpoints
- `GET  /api/addresses` — list all stops
- `POST /api/addresses` — add a stop `{ name, fullAddress, lat, lng, isDepot }`
- `DELETE /api/addresses/:id` — remove one stop
- `DELETE /api/addresses` — clear all stops
- `GET  /api/route/optimize` — compute optimized + naive route, returns both + savings

## Notes
- If `ORS_API_KEY` is missing/invalid, the app automatically falls back to haversine
  (straight-line) distance estimation — verified working, algorithm logic is identical.
- Tested with 5 real Chennai coordinates: nearest-neighbor produced a 41.8% distance
  reduction vs naive input-order routing.
