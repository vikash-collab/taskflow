# Deployment Guide — TaskFlow

This document covers two simple deployment options:

- Option A — Single container (Docker): build frontend, copy into `backend/public`, run backend on a server.
- Option B — Managed hosts: Railway for backend + Postgres, Vercel for frontend.

Prerequisites

- GitHub repository for your code
- Railway account (or another host) for Postgres/backend
- Vercel account for frontend (optional)
- Docker (for container option)

Option A — Docker (single container)

1. Build the image locally:

```bash
docker build -t taskflow:latest .
```

2. Run the container (set environment variables):

```bash
docker run -p 5000:5000 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_SECRET="your_secret" \
  -e FRONTEND_URL="https://your-frontend" \
  taskflow:latest
```

3. The backend will serve the built frontend at `/` and API at `/api` on port `5000`.

Option B — Railway (backend + Postgres) + Vercel (frontend)

1. Push repo to GitHub.

2. Railway — create Postgres plugin and copy `DATABASE_URL`.

3. Railway — create a new project, deploy from GitHub, set the Project Root to `backend`.
   - Environment variables:
     - `DATABASE_URL`
     - `JWT_SECRET`
     - `FRONTEND_URL` (set to your Vercel URL)

4. In Railway console run migrations and seed:

```bash
cd backend
npx prisma migrate deploy
npm run db:seed
```

5. Vercel — create project from GitHub, set Root Directory to `frontend`.
   - Set environment variable `VITE_API_URL` to your Railway backend URL (no trailing slash).

6. Visit the frontend URL and register/login.

Notes

- The repository already includes a script `build:prod` (root package.json) that builds the frontend and copies `dist` into `backend/public` for single-host deployments.
- A `Dockerfile` is included to automate these steps.
