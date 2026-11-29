# Login fixes in this version

**Backend**
- `/api/auth/login` now signs in every role (students use their User ID + hashed PIN). Previously students typed into the wrong form got an error and had to find a second tab.
- Failed-attempt limiter: only failures count and a good sign-in resets it (before, 10 normal logins in 15 minutes locked the demo).
- CORS no longer throws. A blocked origin used to turn the browser preflight into a 500, which looked like "login broken". `*.vercel.app` and localhost are accepted by default; `FRONTEND_URL` still works.
- Database / config problems now return a clear 503 / 500 message instead of "Something went wrong".
- `api/index.js` loads the compiled app safely; `/api/health` also lists the allowed origins.

**Frontend**
- One sign-in form for all four roles, with role-based redirect to the right dashboard.
- If `VITE_API_BASE_URL` is missing in production, the site's catch-all rewrite used to answer login with a web page and the app crashed silently. Now it shows a clear message.
- `VITE_API_BASE_URL` may include a trailing slash or `/api`.
- Login thunks reject malformed replies instead of crashing.

**Latest**
- Demo logins self-repair (missing/partial seed, wrong database, old indexes) via `services/demo.ts`.
- `npm run seed` isolates each step, fixes stale indexes, and ends by really signing in every demo account (prints OK/FAIL per account and the database name).
- Empty `JWT_SECRET` no longer blocks local development; `/api/health` reports `databaseName` and `demoAccounts`.
