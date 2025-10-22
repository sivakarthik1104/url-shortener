# Scalable URL Shortener (Node.js, Express, MongoDB, Redis)

## What
A production-style URL shortener with Redis caching and analytics.

## Quick start (with Docker)
1. Copy `backend/.env.example` -> `backend/.env` and edit.
2. Run:
   ```bash
   docker-compose up --build
   ```
3. Backend: http://localhost:5000

## Endpoints
- `POST /api/shorten` — body: { longUrl, customAlias? }
- `GET /:shortId` — redirect to original URL
- `GET /api/url/:shortId/analytics` — latest analytics (clicks)

## Notes
- Add frontend separately (React recommended) to call `/api/shorten`.
- For production, add Redis-backed rate limiter, logging, monitoring, and JWT auth.
