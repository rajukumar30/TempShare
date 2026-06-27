# TempShare

Instant temporary file and text sharing with room codes. No login required.

## Tech Stack

- Next.js 16 (App Router), React, TypeScript, Tailwind CSS, shadcn/ui
- Supabase PostgreSQL + Storage
- Socket.IO for real-time sync
- Deployed on Vercel + Railway (socket server)

## Getting Started

### 1. Install dependencies

```bash
npm install
cd socket-server && npm install && cd ..
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in your Supabase credentials.

### 3. Set up Supabase

Run the migration in `supabase/migrations/001_initial_schema.sql` against your Supabase project (via SQL Editor or Supabase CLI).

### 4. Run locally

**Option A — Combined dev server (Next.js + Socket.IO on port 3000):**

```bash
npm run dev
```

**Option B — Split (Next.js on 3000, Socket.IO on 4000):**

```bash
# Terminal 1
npm run dev:next

# Terminal 2
npm run dev:socket
```

Set `NEXT_PUBLIC_SOCKET_URL=http://localhost:4000` when using split mode.

## Deployment

1. **Supabase** — Create project, run migration, verify storage bucket
2. **Railway/Render** — Deploy `socket-server/` with env vars from `.env.example`
3. **Vercel** — Deploy root app with all env vars; cron runs cleanup every minute

## Features

- Create/join rooms with 6-character codes
- File upload (drag & drop, 200 MB max) with progress, cancel, retry
- Text snippets with copy button
- Per-item 10-minute expiration with live countdown
- Real-time sync via Socket.IO
- Automatic cleanup of expired content and empty rooms
- Dark/light mode, responsive UI
