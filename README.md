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

No sign-in or route protection yet. Do not deploy.
