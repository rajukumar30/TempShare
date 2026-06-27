# TempShare Deployment Guide

## Live URLs

| Service | URL |
|---|---|
| **Next.js (Vercel)** | https://freetempshare.vercel.app |
| **Socket.IO (Render/Railway)** | Deploy below — then update Vercel env vars |

---

## 1. Vercel (Next.js) — LIVE

**https://freetempshare.vercel.app** — room creation and Supabase are working.

Production env vars configured:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SOCKET_SERVER_SECRET`
- `CRON_SECRET`

Still needed after socket deploy:
- `NEXT_PUBLIC_SOCKET_URL`
- `SOCKET_SERVER_URL`

Redeploy after env changes:
```bash
cd DocShare
npx vercel deploy --prod --yes
```

---

## 2. Socket server — Render (recommended)

Railway trial on your account has **expired**. Use **Render** (free tier) instead.

### Option A — Render MCP (Cursor)

1. Open **Cursor Settings → MCP → Render** and sign in (MCP currently returns `unauthorized` until connected).
2. Ask the agent to create a web service from your GitHub repo.

### Option B — Render Dashboard (manual)

1. Push `tempshare-socket` to GitHub (see below).
2. Go to [Render Dashboard → New Web Service](https://dashboard.render.com/web/new).
3. Connect the repo, set:
   - **Root Directory:** `.` (repo root is `tempshare-socket`)
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Add environment variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `SOCKET_SERVER_SECRET` | Same as Vercel `.env` |
| `ALLOWED_ORIGINS` | `https://freetempshare.vercel.app,http://localhost:3000` |

5. Copy the Render URL (e.g. `https://tempshare-socket.onrender.com`).

### Wire socket URL to Vercel

```bash
cd DocShare
echo "https://YOUR-RENDER-URL.onrender.com" | npx vercel env add NEXT_PUBLIC_SOCKET_URL production --force
echo "https://YOUR-RENDER-URL.onrender.com" | npx vercel env add SOCKET_SERVER_URL production --force
npx vercel deploy --prod --yes
```

---

## 2b. Socket server — Railway (if you upgrade plan)

Railway login works, but project creation requires an active plan.

```bash
cd ../tempshare-socket
npx @railway/cli login
npx @railway/cli init
npx @railway/cli up
```

Set `ALLOWED_ORIGINS` to `https://freetempshare.vercel.app,http://localhost:3000`.

---

## 3. Push socket server to GitHub (for Render)

```bash
cd f:\Raju\codewithraju\tempshare-socket
git init
git add .
git commit -m "TempShare socket server"
git branch -M main
git remote add origin https://github.com/YOUR_USER/tempshare-socket.git
git push -u origin main
```

Add a `.gitignore` with `node_modules/` and `.env` before committing.

---

## 4. Cleanup cron (every minute)

Vercel Hobby only allows **daily** crons. Use [cron-job.org](https://cron-job.org):

- **URL:** `GET https://freetempshare.vercel.app/api/cron/cleanup`
- **Header:** `Authorization: Bearer YOUR_CRON_SECRET`
- **Schedule:** every 1 minute

---

## 5. Supabase

Project: **TempShare** (`wewyeejuhlsshvoxtahp`) — schema migrated.

Dashboard: https://supabase.com/dashboard/project/wewyeejuhlsshvoxtahp

---

## Local development

```bash
cd DocShare
npm run dev          # Next.js + Socket.IO on :3000

# Or split:
npm run dev:next     # :3000
npm run dev:socket   # :4000 (from tempshare-socket)
```
