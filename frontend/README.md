# Frontend (React + Tailwind + Recharts)

## Local run
```bash
cp .env.example .env
npm i
npm run dev
```

## Env vars
- `VITE_API_BASE` should be your backend URL
  - local: `http://localhost:8080`
  - Railway: `https://<your-railway-app>.up.railway.app`
  - Render: `https://<your-service>.onrender.com`

## Deploy to Vercel
1. Import the GitHub repo in Vercel.
2. Set **Root Directory** to `frontend/`
3. Add environment variable:
   - `VITE_API_BASE` = your backend URL
4. Deploy.
