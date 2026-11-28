# admin

Admin dashboard. Runs on http://localhost:3002. Screens are placeholders for now.

```powershell
npm install
npm run dev
npm run typecheck
npm run lint:boundaries
npm run sync            # copy shared types and ARCHITECTURE.md from ../backend
```

## Structure

```text
src/
  app/            login and (dashboard) routes
  modules/        feature code, one folder per module
  shared/         layout and lib
  contracts/      copy from backend, do not edit here
```

## Deploy to Vercel

1. In Vercel, add a new project and import this repository. Keep the detected Next.js settings.
2. Add the environment variables, then deploy.

| Variable | Value |
|---|---|
| `ADMIN_GATE_USER` | a user name without `:` |
| `ADMIN_GATE_PASSWORD` | a long random password |
| `API_INTERNAL_URL` | leave unset until the backend is deployed, then its `https://` address |

Redeploy after changing any variable. Node version (22.x) and region (Mumbai, `bom1`) come from the repository.

## Current limits

There is no real admin sign-in yet. `src/proxy.ts` is a temporary shared-password gate: without both gate
variables a deployed site answers "Admin is locked". Replace it before the admin screens show real data.
