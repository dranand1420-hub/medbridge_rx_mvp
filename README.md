# MedBridge Rx Analytics MVP (Zero/Low-Cost)

A starter multi-user MVP that imitates an EHR-like meds module:
- Auth (JWT + bcrypt)
- Patients + Prescriptions CRUD
- OpenFDA integration for label/brand/generic lookups
- Analytics endpoints:
  - Drug interaction checker (high-priority PDDIs + label warnings)
  - Cost/efficiency patterns
  - Medication trends over time
  - Compliance/adherence tracking

> ⚠️ Safety note: This is a demo/prototype. Do **not** use for clinical decision-making.

## Monorepo
- `backend/` Node.js + Express + PostgreSQL
- `frontend/` React (Vite) + Tailwind + Recharts

## Quick start (local)
### 1) Database
Create a local Postgres DB and user, then set backend env vars.

### 2) Backend
```bash
cd backend
cp .env.example .env
npm i
npm run dev
```

### 3) Frontend
```bash
cd ../frontend
cp .env.example .env
npm i
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Seed demo data (patients + prescriptions)
```bash
cd backend
npm run seed -- --patients 60 --rxPerPatient 3
# For your ask: 200–400 people
npm run seed -- --patients 300 --rxPerPatient 4
```

## Deployment (Free/low-cost)
### Option A (as you requested): Railway + Vercel
- Railway has a **Free** plan that starts with a **30-day trial + $5 credits**, then **$1/month** after credits depending on usage. See Railway pricing.
- Vercel has a free plan suitable for hobby projects.

### Option B (true zero-cost most of the time): Render + Vercel + Supabase/Neon
- Render provides free web services and free Postgres (with limitations).
- Supabase/Neon have free Postgres tiers too.

See `backend/README.md` and `frontend/README.md` for step-by-step deployment.

## API overview
- `POST /auth/signup`
- `POST /auth/login`
- `GET /patients` / `POST /patients` / `PUT /patients/:id` / `DELETE /patients/:id`
- `GET /prescriptions?patientId=...` / `POST /prescriptions` / `PUT /prescriptions/:id` / `DELETE /prescriptions/:id`

Analytics:
- `GET /analysis/interactions?patientId=...`
- `GET /analysis/cost-efficiency?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /analysis/trends?groupBy=month`
- `GET /analysis/adherence?patientId=...`

Drug data:
- `GET /drugs/search?q=amoxicillin`
