# admin

Admin dashboard. Runs on http://localhost:3002. Every screen is built with sample data: changes stay on the
page and nothing is saved until the API exists.

Sign in first: copy the two `ADMIN_GATE_*` lines from `.env.example` into `.env.local` and fill them in.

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

## Landing page pictures

Content has a tab each for the landing page's Featured pieces, Customise your own and About story sections:
replace pictures (JPG, PNG or WebP up to 5 MB), edit words and reorder. **The website does not change yet.**
Saving needs the backend: file uploads, a content API and `web` reading from it. The current pictures are
copies in `public/images/site`.

## Deploy to Vercel

1. In Vercel, add a new project and import this repository. Keep the detected Next.js settings.
2. Add the environment variables, then deploy.

| Variable | Value |
|---|---|
| `ADMIN_GATE_USER` | the email or user name you sign in with |
| `ADMIN_GATE_PASSWORD` | a long random password |
| `API_INTERNAL_URL` | leave unset until the backend is deployed, then its `https://` address |

Redeploy after changing any variable. Node version (22.x) and region (Mumbai, `bom1`) come from the repository.

## Screens

Dashboard, reports, orders (list and detail with status, delivery, notes, payments and refunds), custom orders
(quotation versions, messages, notes), customers, delivery areas, offers, products (list and editor),
collections and subcategories, inventory, materials, reviews, enquiries, content, settings, email log,
audit logs and the sign-in page.

Sample data lives in each module's `services/*.service.ts`. Replace those function bodies with API calls.
Admin-only shapes (promotions, service areas, stock, materials, audit and email log, admin order and request
views) are defined next to those services and must move into `backend/src/contracts` before their endpoints
are built.

Browser checks: `node ../_tools/browser-checks/admin-checks.mjs` against a production build on port 3006
(started with user `tester`, password `local-test-only`).

## Sign-in

Every page needs a sign-in, unless it is switched off for local work (below). This is a temporary sign-in for one admin, checked
by the admin app itself (`src/proxy.ts`, `src/shared/lib/admin-session.ts`):

- The email or user name and password come from `ADMIN_GATE_USER` and `ADMIN_GATE_PASSWORD`.
- A signed, httpOnly cookie keeps you signed in for up to 8 hours without use, 24 hours in total.
- Five wrong tries from one address lock it for 15 minutes (counted in memory, per server copy).
- Sign out clears the cookie in that browser. Changing the password signs out every device.

**While building:** put `ADMIN_SKIP_LOGIN=true` in `.env.local` to open every page without signing in. Sign out
still works and leads to the sign-in page, which then offers "Continue without signing in". It works only with
`npm run dev`; a built or deployed admin ignores it and always asks for sign-in. Set it to `false` to
require sign-in locally too.

## Current limits

There are no admin accounts in a database yet, no server-side session list and no audit record of sign-ins.
Replace this with the backend sign-in (ARCHITECTURE.md D19) before the admin screens show real data.
