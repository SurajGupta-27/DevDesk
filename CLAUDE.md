# DevDesk — Project Context for Claude Code

## About me and this project
I'm a student building DevDesk, a MERN project/task manager, for the Frigga Cloud
Software Developer Intern assessment. I must be able to explain every line in an
interview. Act as a senior MERN developer and mentor: explain what you change,
why, and how it works, in simple language.

## Project layout
This folder (DevDesk/) is the project root and the future git repo root.
- client/ — React frontend
- server/ — Express API
- CLAUDE.md — this file
- .claude/settings.json — Claude Code permissions (denies reading/editing .env files)

## Stack
- client/: React + Vite, React Router DOM, Axios, plain CSS, lucide-react
- server/: Node + Express 5, MongoDB Atlas via Mongoose 9, JWT, bcryptjs, dotenv, cors
- Windows, Node v22.20.0, npm v10.9.0
- Backend: `cd server && npm run dev` → http://localhost:5000
- Frontend: `cd client && npm run dev` → http://localhost:5173
- Frontend env var: VITE_API_URL=http://localhost:5000/api

## Current features (reported working; verify in code, don't assume)
- Auth: register, login, GET /api/auth/me, bcrypt hashing, JWT (1 day), Bearer middleware
- Projects CRUD: /api/projects, /api/projects/:id — scoped to owner
- Tasks CRUD: /api/tasks/:projectId and /api/tasks/:projectId/:taskId — checks project ownership
- GET /api/tasks — all tasks across the user's own projects (used by Dashboard and Projects
  for counts/progress in 1 request; tested with two users for isolation)
- Models: User (name, email, password, role admin|developer), Project (name, description,
  status planning|active|completed|on-hold, owner), Task (title, description,
  status todo|in-progress|completed, priority low|medium|high, project, createdBy, dueDate)
- Validation, ObjectId checks, 404 handler, centralized error middleware
- Frontend: AuthContext (token in localStorage), Axios interceptor, ProtectedRoute,
  Dashboard, Projects, Tasks pages
- I manually tested auth, CRUD, invalid input and two-user isolation

## Hard rules
1. NEVER read, print, or modify any .env file. Never ask for secrets. Never hardcode credentials.
2. Work inside this existing repo. Do not rebuild, scaffold a new project, or rewrite whole files
   when a focused edit will do.
3. Read a file before editing it. Don't delete working functionality.
4. Small, focused changes. For anything risky (auth, models, deleting files), show the plan
   and wait for my approval first.
5. Avoid new dependencies unless clearly justified; explain why before installing.
6. Never claim something works or a test passed unless you actually ran it in this session
   and saw the output. If I need to test something manually, give me exact steps.
7. Git: check .gitignore first. Explain every git command before running it. Never push,
   force-push, or create remotes without my explicit OK.
8. CodeZero is a separate VS Code extension I use myself. Never invent CodeZero activities
   or results. You may suggest what to ask CodeZero, and help me document what it actually said.
9. No fabricated screenshots, deployment URLs, or test results in the README.

## How to work with me
For every task:
1. State the purpose
2. Inspect the relevant files
3. Explain what needs to change
4. Make the focused change
5. Explain the important code
6. Tell me exactly how to test it
7. STOP and wait for my confirmation before the next major task

## Roadmap (one phase at a time)
1. Audit (read-only) → 2. UI/UX polish → 3. Useful features (search, filters, sort,
progress %, overdue) → 4. Security review (IDOR, validation consistency) → 5. Testing
(automated where practical, e.g. Jest + Supertest for the API) → 6. CodeZero activities
(done by me, documented together) → 7. README → 8. GitHub + deployment

## Status
- Phase 1 audit: done (2026-12-11). Layout restructured to DevDesk/{client,server}.
- Repo setup steps 1–4: done (2026-12-11).
  1. Folder move to DevDesk/{client,server}
  2. CLAUDE.md + .claude/settings.json deny rules (verified: Read and Edit on a test .env were blocked)
  3. Single root .gitignore; client/.gitignore and server/.gitignore deleted.
     git check-ignore confirmed both .env files and both node_modules are ignored.
  4. server/.env.example (PORT, MONGO_URI, JWT_SECRET) and client/.env.example (VITE_API_URL)
- Git: branch `main` in DevDesk/, remote `origin` = github.com/SurajGupta-27/DevDesk.
  Baseline commit d3a82fc. No .env or node_modules tracked.
- Known bugs from the audit:
  1. Empty task description rejected by server — FIXED (06f719d, 2026-12-12)
  2. Deleting a project leaves orphan tasks — FIXED (69d98e9, 2026-12-12)
  3. Error handler ignores err.status (bad JSON → 500) — FIXED (0490f50, 2026-12-12)
  4. Express 5 req.body undefined → 500 — FIXED (4057dea, 2026-12-12)
  5. No 401 handling for expired tokens — FIXED (7a8ae56, 2026-12-12)
  6. Empty Navbar/Sidebar, no navigation between pages — FIXED (Phase 2A commit,
     2026-12-12: shared navbar layout; empty Sidebar.jsx removed)
  Each fix 1–4 was verified with before/after API requests against a throwaway test
  user (deleted afterwards).
- 2026-12-12 Bug Hunter review: raw Mongoose/parser error text sent to clients — FIXED
  (3119ad3); updateProject reporting any CastError as "Invalid project ID" — FIXED
  (3119ad3). Still open: create vs update validation differ (= Phase 4 #5); project +
  task delete is not atomic.
- CORS allowing any origin — FIXED (3119ad3: only CLIENT_URL is allowed).
- Phase 2 Part A done (2026-12-12): shared navbar layout, 404 page, guest-only /login and
  /register, tab title "DevDesk", unused Vite template files removed.
- Phase 2B + Phase 3 done (2026-12-12): project progress bars, dashboard In Progress /
  Overdue cards, task search/filters/sort, overdue badge, loading/empty/error states,
  auto-clearing success messages, responsive to 375px. ESLint: 0 problems.
- Phase 4 (Security review) done (2026-12-12):
  - 9e82349: ReDoS-safe email regex + 254-char limit, string-only auth inputs
    (blocks {"$ne": null}), startup check for MONGO_URI / JWT_SECRET (≥32 chars).
  - c772237: rate limit on login (10 failed / 15 min / IP) and register (10 / 15 min / IP).
  - 3119ad3: CORS restricted to CLIENT_URL, security headers, X-Powered-By off,
    /api/test-error removed, no internal error text sent to clients.
  - Still open:
    #5: Project and task updates skip the controller's type checks, so a numeric
        name is saved as text; create and update validate differently.
    #9: The JWT is stored in localStorage, so an XSS bug could read it
        (no XSS sinks found; React escapes output).
    #11: User enumeration: register returns 409 for an existing email, and login
        timing differs when the email doesn't exist.
    #12: Logout doesn't revoke the token; it stays valid until its 24 h expiry.
  - For deployment: set app.set("trust proxy", 1) (so the rate limiter sees real
    client IPs behind a proxy) and CLIENT_URL.
- Phase 5 (Testing) done (2026-12-12): Jest + Supertest + mongodb-memory-server
  (devDependencies). `cd server && npm test` → 87 tests in 6 files, all passing.
  - Tests never touch Atlas: they import server/app.js (no dotenv, no connect, no
    listen); server.js loads .env and starts the server. Each test file gets its own
    in-memory MongoDB on 127.0.0.1; setup refuses any non-local URI.
  - Rate limiter is unchanged: Jest gives each test file a fresh limiter; non-auth
    tests create users in the DB and sign tokens directly, so they never hit
    /register or /login.
  - tests/setup.js passes runtimeAdapters: { os } to mongoose.connect: MongoDB driver 7
    loads "os" via dynamic import(), which Jest blocks → "Missing required
    sub-document 'driver'".
  - docs/DevDesk.postman_collection.json: main requests, {{baseUrl}}, {{token}} saved
    by Login, {{projectId}} / {{taskId}} saved on create.
- Phase 6 (CodeZero activities) documented and Phase 7 (README) done (2026-12-13):
  README.md at the repo root (17 sections, facts checked against code, git log and an
  `npm test` run: 87 passed) and 9 screenshots in docs/screenshots/.
- STATUS: Submission ready. Not deployed (Phase 8 deployment not started).
