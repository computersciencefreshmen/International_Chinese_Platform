# ADR 0005: Split Vercel frontend and Railway backend

- Status: Accepted
- Date: 2026-07-20

## Decision

Serve the Vue SPA from Vercel and the single-instance Fastify API from Railway. Vercel externally rewrites `/api/v1/:path*` to Railway, while classroom WebSockets connect directly to the Railway WSS origin returned in the one-time ticket response.

Generate routing through `vercel.mjs` at build time. Production requires an explicit production Railway origin. Preview may use only an explicitly isolated staging origin; without one, versioned API traffic terminates at a local 503 function and never falls back to production. The narrower `/api/v1/*` boundary keeps the signed mail relay on Vercel, and that relay is disabled in Preview.

## Consequences

HTTP sessions remain first-party HttpOnly cookies. The backend stays at one instance during Beta because classroom presence is in memory. TURN, Redis fan-out and multi-instance high availability are deferred.
