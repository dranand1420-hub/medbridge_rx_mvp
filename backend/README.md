# Backend (Node.js + Express + Postgres)

## Local run
```bash
cp .env.example .env
npm i
npm run dev
```

Backend starts on `http://localhost:8080` (or your `PORT`).

## Notes on drug interactions
- **Comprehensive** drug–drug interaction knowledge bases are typically not free.
- This MVP includes:
  1) **High-priority** interaction pairs derived from the ONC/JAMIA high-severity list (demo subset)
  2) **Label-based** interaction hints by scanning OpenFDA label sections (if available)

You can later swap in a commercial interaction provider (FDB, Micromedex, DrugBank, etc.) behind the same interface.

## Deployment

### Railway + Postgres (as requested)
1. Create a Railway project and add:
   - a **PostgreSQL** plugin/database
   - a **Service** from your GitHub repo (point to `backend/`)
2. Set variables (Railway → Variables):
   - `PORT` (Railway sets this automatically for many templates; keep if needed)
   - `JWT_SECRET`
   - `CORS_ORIGIN` = your Vercel frontend URL (e.g. https://yourapp.vercel.app)
   - `DATABASE_URL` (Railway supplies this for the Postgres plugin)
3. Deploy.

> Railway pricing note: "Free" typically starts with a 30-day trial + credits and may require at least ~$1/mo after credits, depending on usage.

### Render (zero-cost alternative)
- Render offers free web services + free Postgres (limited).
- Create a Render Web Service from `backend/`, and add Render Postgres; set env vars similarly.

## Health check
- `GET /health`
