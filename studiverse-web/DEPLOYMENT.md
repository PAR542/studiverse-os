# Deployment

## Recommended hosting

Use Vercel or Netlify for the frontend. The app is a Vite React build, so it deploys as static files.

If you deploy from the repository root, use the root-level `vercel.json` so Vercel builds `studiverse-web` and rewrites client-side routes back to `index.html`.

## Required environment variables

Set these in your host dashboard:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_OLLAMA_BASE_URL` for AI features

## Build settings

- Build command: `npm run build`
- Output directory: `dist`

## AI features in production

AI Lab, Notes AI, and CodeSense AI need an Ollama-compatible endpoint.

If you do not set `VITE_OLLAMA_BASE_URL`, the rest of the app still works, but AI actions will be disabled with a clear message.

If you want the AI features live in production, point `VITE_OLLAMA_BASE_URL` to:

- a hosted Ollama server
- a reverse proxy in front of Ollama
- an API route on your backend that forwards to Ollama