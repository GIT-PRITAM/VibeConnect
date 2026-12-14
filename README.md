## Real-Time Video Collaboration platform

## Frontend API configuration

Set `VITE_PROD_BACKEND_URL` in the frontend hosting provider's build environment to the backend origin (for example, `https://api.example.com`) and rebuild/redeploy the frontend. Vite embeds `VITE_` variables at build time, so setting it only at runtime will not update an already-built site. Local development uses `VITE_LOCAL_BACKEND_URL`, defaulting to `http://localhost:8000`.
