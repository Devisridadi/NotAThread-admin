# admin

Admin dashboard. Runs on http://localhost:3002. Every screen is built with sample data: changes stay on the
page and nothing is saved until their APIs exist. Signing in is real and needs the API from `../backend`.

Make your admin account there first: `npm run admin:create`.

```powershell
npm install
npm run dev
npm run typecheck
npm run lint:boundaries
npm test
npm run build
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
2. Deploy. The admin stays closed until the backend is deployed and `API_INTERNAL_URL` is set.

| Variable | Value |
|---|---|
| `API_INTERNAL_URL` | the deployed backend's `https://` address |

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

Browser checks are in `../_tools/browser-checks` (see the README there).

## Sign-in

Every page needs a signed-in admin, unless it is switched off for local work (below).

- Accounts are made only with `npm run admin:create` in `backend`; there is no public sign-up or reset.
- The backend holds the session. The browser keeps the `nat_admin_session` cookie, which `src/proxy.ts`
  checks with the API on every request. Without a reachable backend nobody can sign in.
- A sign-in ends after 8 hours without use, or 24 hours in total. Admin accounts never lock; one address is
  refused for a while after 15 wrong tries in 15 minutes. Sign-ins and sign-outs are written to the audit log.
- Sign out ends the session on the server. A new password (`--reset-password`) signs out every device.

**While building:** put `ADMIN_SKIP_LOGIN=true` in `.env.local` to open every page without signing in. Sign out
still works and leads to the sign-in page, which then offers "Continue without signing in". It works only with
`npm run dev`; a built or deployed admin ignores it and always asks for sign-in. Set it to `false` to
require sign-in locally too.

## Current limits

Only signing in is connected to the backend. The screens still show sample data, and their admin APIs are
not built.
