# Smart School Connect

A role-based school platform for **students, teachers, parents and administrators**.
React + Vite + TypeScript + MUI + Redux Toolkit on the frontend; Express + TypeScript + MongoDB (Mongoose) on the backend; optional AI (Gemini, Groq or OpenRouter) with a rule-based fallback.

```
smart-school-connect/
  backend/    Express API  -> deploys to Vercel as a serverless function
  frontend/   React SPA    -> deploys to Vercel as a static site
```

## What is included

| Role | Workspace |
|------|-----------|
| Student | Dashboard with Today's Pulse, assigned and personal tasks, Focus Mode timer, Activity Corner (memory match, word puzzle, 5 quizzes, daily challenge, creative writing), Calm Corner (guided breathing, private mood journal), Progress Garden and achievements, Discover (facts, quotes, trends, saved collection), weekly reflection, messages, AI Study Companion |
| Teacher | Overview, classes and students, Assignment Studio (whole class or chosen students), Review Center with feedback, progress analytics, teaching calendar, messages, AI assistant (summaries, improve a message, draft an announcement; always reviewed before sending) |
| Parent | Family overview, child progress and teacher feedback, Task Planner (teacher assignment, parent-organised steps, released to the child), calendar, messages, AI companion |
| Admin | School overview, user management (create, link families, reset PIN or password, deactivate), classes, reports with CSV export, announcements, system health and audit log |

Light and dark themes, responsive layouts, keyboard-accessible controls and reduced-motion support are built in.

## Privacy rules implemented in the API

* Teachers only see classes, students and results for **their own classes and assignments**.
* Parents only see **their linked children**. Messaging is limited to the teachers of those children.
* A student's **mood journal is only readable by that student**. No teacher, parent or admin endpoint reads it.
* AI context is built on the server from records the signed-in user is already allowed to see.
* Passwords and PINs are hashed (bcrypt). Tokens are signed JWTs. Secrets only exist in environment variables.

## Run locally

Requirements: Node 18+, a MongoDB database (a free MongoDB Atlas cluster works).

```powershell
# 1. Backend
cd backend
copy .env.example .env        # then edit MONGODB_URI and JWT_SECRET
npm install
npm run seed                  # creates demo accounts + sample data (safe to re-run; it repairs missing accounts)
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxies /api to the backend)
```

### Demo accounts (created by `npm run seed`)

They also **repair themselves**: if you sign in with one of the logins below and it fails because the demo users are missing or out of date, the backend creates/fixes them and signs you in. Set `AUTO_SEED_DEMO=false` on a real deployment.


| Role | Sign in with | Secret |
|------|--------------|--------|
| Administrator | `admin@evergreen.demo` | `Demo@1234` |
| Teacher | `teacher@evergreen.demo` | `Demo@1234` |
| Parent | `parent@evergreen.demo` | `Demo@1234` |
| Student | User ID `STU001` (same form, type the PIN in the password box) | PIN `1111` |

More: `teacher2@evergreen.demo`, `parent2@evergreen.demo`, students `STU002` (PIN 2222) and `STU003` (PIN 3333).
**Change or delete these before using real data.** Hide the login shortcuts with `VITE_SHOW_DEMO=false`.

## Deploy to Vercel (two projects, one repository)

### 0. MongoDB Atlas
1. Create a cluster and a database user.
2. *Network Access*: add `0.0.0.0/0` (Vercel uses changing IP addresses).
3. Copy the connection string (`mongodb+srv://...`) and put a database name in it, e.g. `.../smart-school-connect?retryWrites=true&w=majority`.

### 1. Backend project
1. Push this folder to GitHub. In Vercel choose **Add New > Project**, import the repo and set **Root Directory = `backend`**. Framework preset: *Other*.
2. Add environment variables:

| Name | Value |
|------|-------|
| `MONGODB_URI` | your Atlas connection string |
| `JWT_SECRET` | a long random string (32+ characters) |
| `FRONTEND_URL` | leave a placeholder for now, set it in step 3 |
| `NODE_ENV` | `production` |
| `AI_PROVIDER`, `GEMINI_API_KEY` (or Groq / OpenRouter keys) | optional |

3. Deploy. Open `https://YOUR-BACKEND.vercel.app/api/health`. You should see `{"ok":true,...}`.

### 2. Seed demo data (once, from your computer)
Put the **same** `MONGODB_URI` in `backend/.env`, then run `npm run seed` inside `backend`.

### 3. Frontend project
1. Add another Vercel project from the same repo with **Root Directory = `frontend`** (preset: *Vite*).
2. Environment variable: `VITE_API_BASE_URL = https://YOUR-BACKEND.vercel.app` (the backend address only; a trailing slash or `/api` is tolerated).
3. Deploy, then copy the frontend URL.

### 4. Connect them
In the **backend** project set `FRONTEND_URL = https://YOUR-FRONTEND.vercel.app` (exact, no trailing slash; several origins can be comma-separated) and **redeploy** the backend. (Any `*.vercel.app` address is also accepted by default; set `ALLOW_VERCEL_ORIGINS=false` to allow only `FRONTEND_URL`.) Sign in with a demo account.

### Troubleshooting
* *Login does nothing / says "The website is not connected to the API"*: `VITE_API_BASE_URL` is empty in the **frontend** Vercel project. Set it to your backend address and **redeploy the frontend** (Vite bakes it in at build time).
* *Login says "Cannot reach the database"*: wrong `MONGODB_URI`, wrong password, or Atlas Network Access is missing `0.0.0.0/0`. Open `https://YOUR-BACKEND.vercel.app/api/health` for details.
* *Only some accounts sign in*: re-run `npm run seed` (it is safe to repeat and repairs missing demo accounts). Then open `/api/health` on the backend: it reports the number of users, whether the database is connected, and a hint if something is wrong. A healthy demo database shows `"users": 8` and `"demoAccounts": "8/8"`.
* *"Cannot reach the server"* on login: `VITE_API_BASE_URL` is wrong or the frontend was not redeployed after you set it.
* *Browser console shows a CORS error*: `FRONTEND_URL` does not exactly match the frontend address. Fix it and redeploy the backend.
* *"The service is not configured correctly yet"*: `MONGODB_URI` or `JWT_SECRET` is missing, or Atlas Network Access blocks Vercel.
* *AI says "AI unavailable"*: no API key is set or the provider is rate-limited. The app falls back to a plain summary from your records.

## Scripts

| Where | Command | Purpose |
|-------|---------|---------|
| backend | `npm run dev` / `build` / `typecheck` / `seed` | develop, compile, type-check, load demo data |
| frontend | `npm run dev` / `build` / `typecheck` / `test` | develop, production build, type-check, unit tests |

## Design notes

* **Auth:** the token is stored in `localStorage` and sent as a Bearer header, which keeps two separate Vercel domains simple (no cross-site cookies). If you later host both under one domain, moving to HttpOnly cookies is a good hardening step.
* **Serverless entry:** `backend/api/index.js` loads the compiled Express app from `dist/`. `npm run build` compiles TypeScript; if `tsc` reports type errors it still emits JavaScript so a deployment is not blocked, and prints a warning. Run `npm run typecheck` to see them.
* **No email service:** "Forgot password" tells users to contact the administrator, who can reset a password or student PIN.
* **Rate limiting** on sign-in is a small in-memory speed bump (serverless instances are short-lived). Add a shared store (e.g. Upstash Redis) for production-grade limits.
* **Garden points** are computed from real activity and never decrease: assigned task 10, personal task 5, focus session 5, activity 5, saved discovery 2.
