# Flight Price & Mutation Travel Cost Estimator — Finalized Brainstorm & Design Blueprint

> **Status:** Design Blueprint Aligned (Pre-Implementation, Zero Code Edits)  
> **Target Repository:** MPK Workspace (`Project PBNCleaner`)  
> **Last Updated:** 2026-12-11  
> **Placement:** 5th Tab inside **Insight Hub** (`InsightHubPage.tsx`), separate from **Standardisasi Unit (ABK)**

---

## 1. Executive Summary & Locked-In Design Decisions

This feature provides a fast, stateless, *"nice to know"* **Unit-to-Unit Travel & Flight Cost Estimator** for simulating *mutasi* across DJPb work units (Kantor Pusat, 34 Kanwil, 183 KPPN).

| Area | Finalized Decision | Rationale |
| :--- | :--- | :--- |
| **UI Placement** | **5th Tab in Insight Hub** (e.g., `Estimasi Biaya Mutasi`) | Keeps it cleanly separated from `Standardisasi Unit (ABK)` while reusing Insight Hub auth (`insights-beta`) and unit reference data. Hides the left demographic filter sidebar for a clean full-width layout. |
| **Session Scope** | **Stateless Ad-Hoc Simulator** | Pure Unit A → Unit B lookup. **No saved sessions, no Excel upload** in v1. |
| **Airport Matching** | **Coordinate-Based (`lat`/`lon`)** | Uses existing exact `latitude`/`longitude` in `ref_abk_unit` (`Referensi_lokasi.xlsx`, 217 vertical units + 1 Jakarta Kantor Pusat coordinate for IDs `1–12`) matched against an Indonesian commercial airport table seeded from **OurAirports**. |
| **Car / Feeder Cost** | **Base Rp 25.000 (≤ 2 km), + Rp 15.000 / extra km** | Applied to car legs (`Unit ↔ Nearest Airport` and short-distance local land routes), using Haversine distance × `1.3` road detour factor. |
| **Train (Jawa) Cost** | **Distance-Based Formula (No KAI API)** | PT KAI has **no free/public developer API** (B2B partners only). Uses a clean formula: `Rp 50.000 + Rp 1.000/km` (Eksekutif benchmark, with optional Ekonomi range `Rp 50.000 + Rp 600/km`) + Google Maps Transit deep-link. |
| **Flight API** | **SerpApi Google Flights (Free Tier: 250/mo) + MySQL Cache** | Full Indonesian LCC coverage (Garuda, Citilink, Lion Air, Batik Air, Super Air Jet, Wings Air, Pelita Air). Queries **One-Way only** with 7–14 day DB cache + zero-cost fallback + Google Flights deep-link. |
| **1-Way, 2-Way & Pax** | **Simple Multiplication** | `Total = Base_1Way × (2 if 2-Way else 1) × pax` (`1–6` pax). Zero extra API calls for 2-Way or multiple passengers. |
| **Map Visualization** | **Reuse Existing D3 Indonesia Map** | Reuses `frontend/public/maps/indonesia-38-provinces.topo.json` with auto-zoom bounding box, dashed land/feeder lines + **"Buka di Google Maps"** route links, and a bold curved **flight arc with big directional arrow / plane icon** + **"Cek di Google Flights"** link. |

---

## 2. Existing Project Assets Leveraged

1. **`ref_abk_unit` / `backend/data-source/Referensi_lokasi.xlsx`:**
   - Sheet `Ref Lokasi Unit2` already contains exact `latitude`, `longitude`, `provinsi`, and `region` (`Sumatera`, `Jawa`, `Kalimantan`, `Bali Nustra`, `Sulawesi`, `Papamama`) for all **217 vertical units** (0 missing coordinates).
   - Sheet **`Ref Lokasi Bandara`** already exists as an empty tab — ideal canonical home for our seeded Indonesian commercial airports.
   - The **12 Kantor Pusat & BLU units** (IDs `1–12` in `004_populate_ref_unit_kerja.sql`) resolve to Jakarta Kantor Pusat (`-6.1702, 106.8370`, Lapangan Banteng → `CGK`).
2. **Existing D3 Map Assets (`frontend/public/maps/indonesia-38-provinces.topo.json`):**
   - Already cached client-side via `readCachedTopoJson` / `writeCachedTopoJson` (`insightCache.ts`) and rendered with `d3-geo` (`geoMercator`).
3. **Repo Architecture Guardrails (`docs/ARCHITECTURE.md` & `docs/CLAUDE.md`):**
   - Frontend feature module: `frontend/src/features/flight_estimate/` (every `.tsx` file strictly `< 250 lines`) + `frontend/src/services/api/flightEstimate.ts` + Vitest/RTL tests.
   - Backend layering: `app/api/flight_estimate.py`, `app/services/flight_estimate/`, `app/models/flight_estimate.py`, `app/schemas/flight_estimate.py`, and next sequential SQL migration `backend/sql/011_create_flight_estimate_tables.sql`.

---

## 3. Airport Coordinates & Resolution Logic

### 3.1 Airport Dataset Source: OurAirports (`airports.csv`)
- **URL:** `https://davidmegginson.github.io/ourairports-data/airports.csv` (Free, Public Domain / PDDL).
- **Seed Filter:** `iso_country == "ID"` AND `scheduled_service == "yes"` AND non-empty `iata_code`.
- **Tier Prioritization:**
  - Match each unit's `(lat, lon)` to the nearest active **`large_airport` or `medium_airport`** first (guarantees valid Google Flights coverage and avoids tiny *perintis* strips like `TPK`, `TXE`, `KRC`, `RAQ` that return 0 results on Google Flights).
  - Include a small curated list of essential island `small_airport` exceptions where commercial flights operate (e.g., `GNS` Gunung Sitoli / Nias, `NAH` Tahuna / Sangihe, `KSR` Selayar, `LKA` Larantuka, `RTG` Ruteng, `ABU` Atambua, `SXK` Saumlaki, `FKQ` Fak-Fak, `ZRI` Serui) — with automatic fallback to the nearest `large`/`medium` hub if Google Flights returns 0 results for a small airport.

### 3.2 Distance Calculation
- **Straight-Line Distance:** Standard Haversine formula `haversine_km(lat1, lon1, lat2, lon2)`.
- **Estimated Road Distance (for Car/Train):**
  $$d_{\text{road}} = \text{round}(d_{\text{haversine}} \times 1.3,\ 1)$$
  *(Accounts for real Indonesian road winding; clearly labeled as `~X km estimasi jalan` alongside a 1-click Google Maps route link for exact live road navigation.)*

---

## 4. Routing & Pricing Rules

### 4.1 Travel Mode Decision Tree

```mermaid
flowchart TD
    A["Input: Unit Asal, Unit Tujuan, 1-Way/2-Way, Pax"] --> B["Lookup lat/lon & region for both units"]
    B --> C["Resolve Nearest Commercial Airport A & B + Road Distance"]
    C --> D{"Same Airport (A == B)?"}
    D -- Yes --> E["Mode: Mobil / Darat Lokal (Direct Unit A -> Unit B)"]
    D -- No --> F{"Both Units in Region 'Jawa'?"}
    F -- Yes --> G["Mode: Kereta Api (KAI) + Optional 'Bandingkan Pesawat' Toggle"]
    F -- No --> H{"Same Island & Haversine < 200 km (non-Papua)?"}
    H -- Yes --> I["Mode: Mobil / Darat Antar-Kota (Direct Unit A -> Unit B)"]
    H -- No --> J["Mode: Pesawat (Feeder A + Flight A->B + Feeder B)"]
    J --> K{"Fresh Cache in flight_price_cache (7-14d TTL)?"}
    K -- Yes --> L["Return Cached One-Way Airfare"]
    K -- No --> M["Query SerpApi Google Flights (One-Way, IDR)"]
    M --> N{"Results Found?"}
    N -- Yes --> O["Save to Cache"]
    N -- No --> P["Fallback: Hub Retry or Distance Airfare Formula + Google Flights Link"]
    L --> Q["Multiply by (2 if 2-Way else 1) x Pax"]
    O --> Q
    P --> Q
    E --> Q
    G --> Q
    I --> Q
```

### 4.2 Exact Cost Formulas

1. **Car / Land Feeder Cost (`Unit ↔ Airport` or Local Land Route):**
   - If $d_{\text{road}} \le 2\text{ km}$:
     $$\text{CarCost} = \text{Rp } 25{,}000$$
   - If $d_{\text{road}} > 2\text{ km}$:
     $$\text{CarCost} = \text{Rp } 25{,}000 + \lceil d_{\text{road}} - 2 \rceil \times \text{Rp } 15{,}000$$

2. **Train Cost (`Jawa ↔ Jawa`, KAI Estimate):**
   - Why formula instead of API: **PT KAI has no free/public developer API** (strictly B2B commercial partnerships).
   - Formula (Eksekutif benchmark, 1-Way per pax):
     $$\text{TrainCost} = \text{Rp } 50{,}000 + \text{round}(d_{\text{road}}) \times \text{Rp } 1{,}000$$
     *(Sample sanity check: Jakarta–Bandung ~150 km → Rp 200.000; Jakarta–Semarang ~450 km → Rp 500.000; Jakarta–Surabaya ~780 km → Rp 830.000. We can also display an Ekonomi–Eksekutif range: `Rp 50k + 600/km` to `Rp 50k + 1.000/km`!)*
   - For long Java corridors (`> 450 km`, e.g., Jakarta ↔ Surabaya/Malang/Banyuwangi), provide a 1-click **"Bandingkan dengan Pesawat"** button.

3. **Flight Cost (One-Way per pax):**
   - **Primary:** SerpApi `google_flights` (`type=2` one-way, `currency=IDR`, default target date = next Wednesday `+21 days` for non-spike normal-season pricing, or user-chosen date).
   - **Cache & Credit Control (On-Demand, No Bulk Pre-Fetch):** Stored in `flight_price_cache` (TTL 7–14 days). Only fetched when user clicks **"Hitung Estimasi"** (never on dropdown change, and never bulk-prefetched across all ~4,160 airport pairs). Repeat lookups (including 2-Way `2×` and `1–6` pax) use **0 SerpApi credits**; credits are only spent again when the cache expires or the user explicitly clicks **"Sync / Refresh Harga"**.
   - **Zero-Cost Fallback (if 250/mo free quota is reached or API unavailable):**
     - Domestic Indonesia airfare distance heuristic calibrated to Kemenhub TBA/TBB (~`Rp 450.000 base + Rp 1.100/km` for economy, clearly badged as **`Estimasi Jarak (Fallback)`**), paired with a 1-click **"Cek Harga Live di Google Flights"** link.

4. **Grand Total Multiplication:**
   - **1-Way (1 Pax):**
     - *Flight Mode:* `Feeder(Origin → Airport A) + Flight(Airport A → Airport B) + Feeder(Airport B → Dest)`
     - *Train Mode:* `TrainCost(Origin → Dest)`
     - *Local Car Mode:* `CarCost(Origin → Dest)`
   - **Final Displayed Total:**
     $$\text{GrandTotal} = \text{Base}_{1\text{-way}} \times (\text{2 if PP else 1}) \times \text{Pax}$$

---

## 5. Visual Design & Map UX (5th Tab in Insight Hub)

### Layout Sketch (Full-Width, No Demographic Filter Sidebar)
1. **Top Control Bar:**
   - `Unit Asal` (searchable dropdown of all 228 units, showing province/region tag)
   - Swap button (`⇄`)
   - `Unit Tujuan` (searchable dropdown)
   - `Arah`: `1 Arah (Sekali Jalan)` | `2 Arah (PP = 2×)`
   - `Jumlah Orang`: `1` – `6` pax stepper
   - `Tanggal Referensi` (optional date picker, defaults to `+21 hari`)
   - Primary CTA: **`Hitung Estimasi`** (plus subtle quota/cache status badge)
2. **Main 2-Column Stage:**
   - **Left (~60%): Interactive D3 Indonesia Route Map** (reusing `indonesia-38-provinces.topo.json`):
     - Automatically zooms & pans smoothly to fit Origin + Destination + Airports.
     - **Land / Feeder Legs:** Styled dashed route line with distance pill (`~29 km`) + click/button to open exact turn-by-turn **Google Maps Directions** (`https://www.google.com/maps/dir/?api=1&origin=lat1,lon1&destination=lat2,lon2&travelmode=driving`).
     - **Flight Leg:** Bold curved **Bézier arc** connecting `Airport A → Airport B` with a prominent **flying arrow + airplane icon** in the center, IATA badges (`CGK`, `UPG`), and a **"Cek di Google Flights"** link.
     - **Train Leg (Jawa):** Emerald curved rail-styled path with train icon + **Google Maps Transit** link (`travelmode=transit`).
   - **Right (~40%): Cost Breakdown Card:**
     - Headline **Total Estimasi** (large clear `Rp` readout for selected `1-Way/2-Way × Pax`).
     - Step-by-step leg timeline:
       1. 🚗 **Darat Asal:** `Unit A → Bandara A (~X km)` — `Rp ...` + `[Google Maps ↗]`
       2. ✈️ **Penerbangan:** `Bandara A → Bandara B (Maskapai, durasi, transit)` — `Rp ...` *(Min – Median)* + `[Google Flights ↗]` *(badge: `Live` / `Cache X hari lalu` / `Estimasi Fallback`)*
       3. 🚗 **Darat Tujuan:** `Bandara B → Unit B (~Y km)` — `Rp ...` + `[Google Maps ↗]`
     - Summary footer showing `Per Orang (1 Arah)`, `Per Orang (2 Arah)`, and `Total (N Orang)` + button to force-refresh cached flight price (when quota allows).

---

## 6. Minimal Backend & Frontend Architecture (Ready for Implementation)

### Database (`backend/sql/011_create_flight_estimate_tables.sql`)
1. **`ref_airports`**: `iata_code (PK)`, `icao_code`, `name`, `municipality`, `provinsi`, `airport_tier`, `scheduled_service`, `latitude`, `longitude`, `is_active`.
2. **`flight_price_cache`**: `id (PK)`, `origin_iata`, `dest_iata`, `target_date`, `provider`, `min_price_idr`, `median_price_idr`, `max_price_idr`, `cheapest_airline`, `stops`, `duration_min`, `fetched_at`, `expires_at`.

### Backend Modules (`backend/app/`)
- `api/flight_estimate.py` — Thin FastAPI router (`GET /insights/pbn/database/flight-estimate/units`, `POST /insights/pbn/database/flight-estimate/calculate`, `GET /insights/pbn/database/flight-estimate/quota`).
- `services/flight_estimate/`
  - `airport_resolver.py` — Seeds `ref_airports` from OurAirports CSV / `Ref Lokasi Bandara`, computes Haversine + `1.3×` road distance, selects nearest commercial airport & mode (`car` / `train` / `flight`).
  - `pricing_engine.py` — Car formula (`25k + 15k/km`), Java train formula (`50k + 1k/km`), SerpApi Google Flights client, DB cache manager, and zero-cost distance fallback.
  - `links.py` — Builds Google Maps directions URLs & Google Flights deep-links.

### Frontend Modules (`frontend/src/`)
- `services/api/flightEstimate.ts` — Domain API client.
- `features/flight_estimate/` (every `.tsx` `< 250 lines`):
  - `FlightEstimateTab.tsx` — Main 5th tab container.
  - `components/EstimateControls.tsx` — Unit pickers, swap, 1-Way/2-Way, pax, date, submit.
  - `components/RouteArcMap.tsx` — D3 Indonesia map with auto-zoom, dashed feeder lines, curved flight arc & big flying arrow.
  - `components/CostBreakdownPanel.tsx` — Step-by-step cost cards, totals, cache/source badges, Google Maps & Google Flights links.
  - `hooks/useFlightEstimate.ts` — State & API calls.
  - `__tests__/FlightEstimateTab.test.tsx` — Vitest + RTL specs.

---

## 7. Implementation Readiness & Environment Configuration

All core product & technical decisions are finalized and ready for orchestrated implementation:

- **SerpApi Configuration (Already Provisioned):**
  - `SERPAPI_API_KEY` is **already stored locally in gitignored `backend/.env`** *(intentionally NOT written into this git-tracked markdown file to avoid leaking secrets in repository history)*.
  - Also add an empty `SERPAPI_API_KEY=` placeholder to `backend/.env.example` during implementation.
  - **SerpApi Endpoint & Params:** `GET https://serpapi.com/search.json` with `engine=google_flights`, `departure_id=<ORIGIN_IATA>`, `arrival_id=<DEST_IATA>`, `outbound_date=<YYYY-MM-DD>`, `type=2` (one-way), `currency=IDR`, `hl=id`, `gl=id`, `api_key=<SERPAPI_API_KEY>`.
  - **Fallback Chain:** `MySQL Cache (7–14d TTL)` → `SerpApi Google Flights (250/mo free)` → `Distance-based domestic airfare fallback (Rp 450.000 + Rp 1.100/km)` + always-present 1-click **"Cek di Google Flights"** external link.
- **Architectural Checklist (for Orchestrator):**
  - Backend: `backend/sql/011_create_flight_estimate_tables.sql`, `app/models/flight_estimate.py`, `app/schemas/flight_estimate.py`, `app/services/flight_estimate/` (`airport_resolver.py`, `pricing_engine.py`, `links.py`), `app/api/flight_estimate.py`, and `pytest` unit/integration tests (mocking SerpApi HTTP calls).
  - Frontend: `frontend/src/services/api/flightEstimate.ts`, `frontend/src/features/flight_estimate/` (every `.tsx` `< 250 lines`), wired as the **5th tab** in `InsightHubPage.tsx` (hiding the left demographic filter sidebar while active), plus Vitest + React Testing Library specs.
  - CI Gates: `pytest`, `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`.
