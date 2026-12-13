# DevDesk

A full-stack MERN project and task manager for developers: organise projects, track tasks and deadlines, and see progress at a glance.

> Built for the **Frigga Cloud Software Developer Intern** assessment.
> Status: runs locally; **not deployed yet**.

---

## Table of contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech stack](#tech-stack)
4. [Architecture](#architecture)
5. [Folder structure](#folder-structure)
6. [Data models](#data-models)
7. [API endpoints](#api-endpoints)
8. [Authentication and security](#authentication-and-security)
9. [Setup and installation](#setup-and-installation)
10. [How to run](#how-to-run)
11. [Screenshots](#screenshots)
12. [Testing](#testing)
13. [AI development experience with Code0](#ai-development-experience-with-code0)
14. [Code0 activities](#code0-activities)
15. [Known limitations](#known-limitations)
16. [Future improvements](#future-improvements)

---

## Overview

Developers usually juggle several projects at once, each with its own tasks, priorities and deadlines. Keeping track of all of that in notes or chat threads makes it easy to miss a deadline or lose sight of how far a project has got.

DevDesk puts it in one place. Each user has a private workspace where they can:

- create projects and break them into tasks,
- set a status, priority and due date on every task,
- see at a glance how many tasks are done, in progress and overdue,
- find tasks quickly with search, filters and sorting.

Every user only ever sees their own data. The server checks ownership on every request.

---

## Features

**Authentication**
- Register and log in with email and password (passwords hashed with bcrypt).
- JWT-based sessions (1-day expiry). The token is sent as a `Bearer` header by an Axios interceptor.
- If any request returns **401** (for example, an expired token), the user is logged out automatically and sent to `/login`. A wrong password on the login form just shows the error.
- Logged-in users who open `/login` or `/register` are redirected to `/dashboard`.

**Projects**
- Create, view, edit and delete projects (name, description, status: planning / active / completed / on-hold).
- Each project card shows **"X of Y tasks done"** with a progress bar.
- Deleting a project also deletes its tasks, and the confirmation prompt says how many tasks will go with it.

**Tasks**
- Create, view, edit and delete tasks inside a project (title, description, status, priority, optional due date).
- **Search** by title, **filter** by status and priority, and **sort** by newest or by due date (tasks without a due date go last). This all runs in the browser, on data that's already loaded.
- A red **Overdue** badge on tasks whose due date has passed and that aren't completed. A task due today isn't overdue yet.

**Dashboard**
- Stat cards: My Projects, My Tasks, Completed, **In Progress**, **Overdue**.
- Recent projects, each with its own progress bar.
- Loads everything in two requests (projects plus `GET /api/tasks`) instead of one request per project.

**UI and UX**
- One shared layout for logged-in pages: a top navbar with the active link highlighted, the user's name and a Logout button.
- A "Page not found" page for unknown URLs.
- Loading states, empty states ("No projects yet", "No tasks match your filters" with a *Clear filters* button), and a clear error with a **Try again** button if loading fails.
- Success messages that disappear after 3 seconds, and a confirmation before every delete.
- Submit buttons are disabled while a request is in flight ("Signing in…", "Creating Account…").
- Responsive down to 375px wide (tested in a phone view).

**Security** (details in [Authentication and security](#authentication-and-security))
- Ownership checks on every query, rate-limited login and registration, CORS restricted to the frontend, basic security headers, type-checked input, and safe error messages.

---

## Tech stack

Versions are the ranges declared in `package.json`.

| Layer | Technology |
|---|---|
| Frontend | React `^19.3.1`, React DOM `^19.3.1`, React Router DOM `^7.18.7`, Axios `^1.22.0`, lucide-react `^1.90.0`, plain CSS |
| Build / lint | Vite `^8.4.0`, @vitejs/plugin-react `^6.3.0`, ESLint `^10.15.0`, eslint-plugin-react-hooks `^7.1.1`, eslint-plugin-react-refresh `^0.5.8` |
| Backend | Node.js (developed on v22.20.0), Express `^5.3.0`, Mongoose `^9.13.4`, jsonwebtoken `^9.0.3`, bcryptjs `^3.0.3`, express-rate-limit `^8.7.6`, cors `^2.8.6`, dotenv `^18.0.10` |
| Database | MongoDB Atlas |
| Testing | Jest `^30.5.2`, Supertest `^7.3.2`, mongodb-memory-server `^12.0.0` |
| Dev tools | nodemon `^3.1.14`, Postman (collection in `docs/`) |

---

## Architecture

The client and server are two separate apps that share no code and talk only over HTTP and JSON.

- **Client:** React pages call the API through one Axios instance (`services/api.js`). It attaches the JWT to every request, and logs the user out on any 401.
- **Server:** `server.js` loads `.env`, checks the required variables, connects to MongoDB and starts listening. `app.js` holds the Express app itself: middleware, routes and error handling. The tests import `app.js` directly, so they never load `.env` or touch the real database.
- **Request path:** routes → middleware (rate limiter, `protect`) → controllers (validation, ownership-scoped queries) → Mongoose models → MongoDB Atlas.

```
 Browser  (React + Vite, http://localhost:5173)
   pages / components ── useAuth() ── token + user in localStorage
          │
          ▼
   services/api.js  (Axios)
     request interceptor:  Authorization: Bearer <token>
     response interceptor: 401 → logout() → /login
          │   HTTP + JSON
          ▼
 Express API  (http://localhost:5000, app.js)
   cors(CLIENT_URL) → security headers → express.json() → req.body ?? {}
          │
          ▼
   routes/        /api/auth · /api/projects · /api/tasks
          │
          ▼
   middleware/    rate limiter (login, register) · protect (verify JWT, load user)
          │
          ▼
   controllers/   validate input · every query scoped to req.user.id
          │
          ▼
   models/        Mongoose: User · Project · Task
          │
          ▼
   MongoDB Atlas

 Unknown route → notFound (404)    Thrown error → errorHandler (correct status, safe message)
```

---

## Folder structure

```
DevDesk/
├── client/                         React + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── .env.example
│   ├── README.md                   (default Vite readme)
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx                entry point: wraps <App /> in <AuthProvider>
│       ├── App.jsx                 all routes
│       ├── App.css, index.css      styles
│       ├── components/             Layout, Navbar, ProtectedRoute, GuestRoute, ProjectProgress
│       ├── context/                AuthContext.jsx (AuthProvider), useAuth.js (context + hook)
│       ├── hooks/                  useProjectsAndTasks.js, useTimedMessage.js
│       ├── pages/                  Login, Register, Dashboard, Projects, Tasks, NotFound
│       ├── services/api.js         Axios instance + request/response interceptors
│       └── utils/taskStats.js      isOverdue(), getProjectProgress()
├── server/                         Express API
│   ├── server.js                   loads .env, checks env vars, connects to MongoDB, listens
│   ├── app.js                      Express app (middleware, routes, errors); imported by tests
│   ├── config/db.js                Mongoose connection
│   ├── controllers/                authController, projectController, taskController
│   ├── middleware/                 authMiddleware (protect), errorMiddleware (notFound, errorHandler)
│   ├── models/                     User, Project, Task
│   ├── routes/                     authRoutes, projectRoutes, taskRoutes
│   ├── utils/validationMessage.js  turns Mongoose errors into short, safe messages
│   ├── tests/                      6 *.test.js files + setup.js + helpers.js
│   ├── jest.config.js
│   └── .env.example
├── docs/
│   ├── DevDesk.postman_collection.json
│   └── screenshots/                9 PNG screenshots used in this README
├── CLAUDE.md                       project context and rules for the AI assistant
├── .claude/settings.json           blocks the AI assistant from reading or editing .env files
└── .gitignore                      ignores node_modules/, .env files, dist/, coverage/, logs
```

---

## Data models

All three schemas have `timestamps: true`, so `createdAt` and `updatedAt` are added automatically.

**User** (`server/models/User.js`)

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trimmed, min 2 characters |
| `email` | String | required, **unique**, lowercased, trimmed, email format (max 254 characters is checked in the controller) |
| `password` | String | required, stored as a **bcrypt hash** (min 8 characters before hashing) |
| `role` | String | `admin` or `developer`, default `developer` |

**Project** (`server/models/Project.js`)

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trimmed, 3–100 characters |
| `description` | String | required, trimmed, max 1000 characters |
| `status` | String | `planning`, `active`, `completed` or `on-hold`, default `planning` |
| `owner` | ObjectId → **User** | required |

**Task** (`server/models/Task.js`)

| Field | Type | Rules |
|---|---|---|
| `title` | String | required, trimmed, 3–100 characters |
| `description` | String | optional, trimmed, max 1000 characters, default `""` |
| `status` | String | `todo`, `in-progress` or `completed`, default `todo` |
| `priority` | String | `low`, `medium` or `high`, default `medium` |
| `project` | ObjectId → **Project** | required |
| `createdBy` | ObjectId → **User** | required |
| `dueDate` | Date | optional, default `null` |

**Relationships**

```
User 1 ──── * Project      (Project.owner → User)
Project 1 ── * Task        (Task.project → Project)
User 1 ──── * Task         (Task.createdBy → User)
```

Deleting a project deletes all of its tasks (`Task.deleteMany` in `deleteProject`).

---

## API endpoints

Base URL: `http://localhost:5000`. "Auth" means the request needs an `Authorization: Bearer <token>` header. Every protected route only reads or changes data the logged-in user owns. Another user's project or task returns **404**.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | No | API welcome message |
| POST | `/api/auth/register` | No | Register a user. Rate-limited: 10 requests / 15 min / IP |
| POST | `/api/auth/login` | No | Log in and receive a JWT. Rate-limited: 10 **failed** attempts / 15 min / IP |
| GET | `/api/auth/me` | Yes | Returns the logged-in user's id and role |
| GET | `/api/projects` | Yes | List the user's projects (newest first) |
| POST | `/api/projects` | Yes | Create a project |
| GET | `/api/projects/:id` | Yes | Get one project |
| PUT | `/api/projects/:id` | Yes | Update name / description / status |
| DELETE | `/api/projects/:id` | Yes | Delete a project **and its tasks** |
| GET | `/api/tasks` | Yes | All tasks across the user's own projects (used by Dashboard and Projects) |
| POST | `/api/tasks/:projectId` | Yes | Create a task in a project |
| GET | `/api/tasks/:projectId` | Yes | List a project's tasks (newest first) |
| GET | `/api/tasks/:projectId/:taskId` | Yes | Get one task |
| PUT | `/api/tasks/:projectId/:taskId` | Yes | Update title / description / status / priority / dueDate (only these fields) |
| DELETE | `/api/tasks/:projectId/:taskId` | Yes | Delete a task |

Responses are JSON with a `success` flag and a `message`. Typical status codes:
- `400`: invalid input, a malformed JSON body or an invalid ID
- `401`: missing, invalid or expired token
- `404`: not found, or not yours
- `409`: email already registered
- `429`: rate limit hit
- `500`: an unexpected error, always answered with a generic message

---

## Authentication and security

| Area | How DevDesk handles it |
|---|---|
| **Passwords** | Hashed with bcrypt (cost factor 12). Never returned by the API. `protect` loads the user with `.select("-password")`. |
| **JWT** | Signed with `JWT_SECRET`, expires after 1 day. `protect` verifies the token **and** checks that the user still exists in the database on every request. |
| **Ownership (IDOR)** | Every project query filters by `owner: req.user.id`. Every task route first checks that the user owns the parent project. Someone else's data returns 404. |
| **Mass assignment** | `updateTask` only copies whitelisted fields. `owner`, `project` and `createdBy` can't be set from the request body. |
| **Input validation** | Auth inputs must be real strings, so objects like `{"$ne": null}` are rejected with 400. Emails are limited to 254 characters and checked with a ReDoS-safe regex. Controllers check required fields, enums, ObjectIds and due dates, and Mongoose schemas enforce lengths. |
| **Brute force** | `express-rate-limit` on login (only failed attempts count) and register: 10 per IP per 15 minutes, then **429**. |
| **CORS** | Only the frontend origin (`CLIENT_URL`, default `http://localhost:5173`) may call the API from a browser. |
| **Headers** | `X-Powered-By` disabled. `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` are set by a small middleware, without adding helmet. |
| **Error messages** | 500s always say "Internal server error". Validation errors become short messages like "Title must be at least 3 characters", without model names or submitted values. Details are only logged on the server. |
| **Configuration** | The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing, or if `JWT_SECRET` is shorter than 32 characters. `.env` files are git-ignored, and `.env.example` files contain placeholders only. |
| **Client** | An Axios response interceptor logs the user out on any 401. Logged-in pages sit behind `ProtectedRoute`. |

Known gaps are listed under [Known limitations](#known-limitations).

---

## Setup and installation

**Prerequisites:** Node.js (developed on v22.20.0) and npm, plus a MongoDB Atlas cluster or any MongoDB connection string.

```bash
git clone https://github.com/SurajGupta-27/DevDesk.git
cd DevDesk
```

**Backend**

```bash
cd server
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

Fill in `server/.env` (placeholder values shown):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>
CLIENT_URL=http://localhost:5173
JWT_SECRET=<a long random string, at least 32 characters>
```

You can generate a strong `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Frontend**

```bash
cd ../client
npm install
cp .env.example .env        # on Windows: copy .env.example .env
```

```env
VITE_API_URL=http://localhost:5000/api
```

Vite puts every `VITE_` variable into the browser bundle, so never put secrets in `client/.env`.

---

## How to run

| What | Command | Result |
|---|---|---|
| Backend (dev, auto-reload) | `cd server && npm run dev` | API on http://localhost:5000 |
| Backend (plain) | `cd server && npm start` | same, without nodemon |
| Frontend | `cd client && npm run dev` | App on http://localhost:5173 |
| API tests | `cd server && npm test` | 87 Jest + Supertest tests |
| Lint frontend | `cd client && npm run lint` | ESLint |
| Production build | `cd client && npm run build` | output in `client/dist/` |

The first `npm test` run downloads a MongoDB binary for mongodb-memory-server, so it can take a while. The tests need **no `.env` and no Atlas connection**.

---

## Screenshots

**Login and register**

![Login page](docs/screenshots/login.png)
![Register page](docs/screenshots/register.png)

**Dashboard**

![Dashboard](docs/screenshots/dashboard.png)

**Projects**

![Projects page](docs/screenshots/projects.png)

**Tasks**

![Tasks page](docs/screenshots/tasks.png)

**Tests passing**

![Jest tests passing](docs/screenshots/tests-passing.png)

**Code0: Code Graph and Git Tree** (Activity 1)

![Code0 Code Graph](docs/screenshots/code0-graph.png)
![Code0 Git Tree (1)](docs/screenshots/code0-git-tree_1.png)
![Code0 Git Tree (2)](docs/screenshots/code0-git-tree_2.png)

---

## Testing

### Automated API tests

`cd server && npm test` runs **87 tests in 6 files**, all passing. The per-file counts below come from the last run, on 2026-12-13.

| File | Tests | What it covers |
|---|---|---|
| `auth.test.js` | 15 | register, login, and `GET /api/auth/me` (the `protect` middleware) |
| `projects.test.js` | 21 | projects CRUD and validation errors (400) |
| `tasks.test.js` | 29 | tasks CRUD and validation errors (400) |
| `isolation.test.js` | 12 | user B can't read, change or delete user A's projects and tasks (404), list endpoints don't leak A's data, and A's data is unchanged afterwards |
| `regressions.test.js` | 8 | one test (or more) per fixed bug: malformed JSON → 400, missing body → 400, empty task description allowed, deleting a project deletes its tasks, and the ReDoS-safe email regex (100 KB input) |
| `rateLimit.test.js` | 2 | successful logins are never blocked, and the 11th failed login returns 429 |

**How the tests stay away from real data**
- Each test file starts its own throwaway **in-memory MongoDB** (mongodb-memory-server) on `127.0.0.1`. `tests/setup.js` refuses to run against any non-local database.
- Tests import `app.js`, not `server.js`, so the real `.env` and the Atlas `MONGO_URI` are never loaded. A dummy `JWT_SECRET` is set for the tests only.
- Collections are emptied after every test.
- Tests other than the auth ones create users directly in the database and sign tokens themselves, so they never hit the rate-limited auth routes.

### Bugs fixed, with before/after evidence

Each fix was checked by sending the same request before and after the change, against a separate test server and a throwaway user. The user was deleted afterwards.

| Bug | Request | Before | After | Commit |
|---|---|---|---|---|
| Error handler ignored the error's own status | `POST /api/projects` with malformed JSON | 500 | 400 | `0490f50` |
| Express 5 leaves `req.body` undefined | 5 routes (login, create/update project, create/update task) with no body | 500 on all 5 | 400 on all 5 | `4057dea` |
| Empty task description rejected | `POST /api/tasks/:projectId` with `"description": ""` | 400 | 201 | `06f719d` |
| Deleting a project left its tasks behind | `DELETE /api/projects/:id` on a project with 2 tasks, then count its tasks in MongoDB | 200, but 2 orphaned tasks | 200, 0 tasks (another project's tasks untouched) | `69d98e9` |
| Expired token left the user looking logged in (frontend) | any API call with an invalid or expired token | stayed on the page | logged out and redirected to `/login` | `7a8ae56` |

### Postman collection

`docs/DevDesk.postman_collection.json` has **14 requests**: 3 auth, 5 projects and 6 tasks. It uses the variables `{{baseUrl}}` and `{{token}}` (saved automatically by the Login request), plus `{{projectId}}` and `{{taskId}}` (saved when you create a project or task).

---

## AI development experience with Code0

**Tools.** I used **Claude Code** directly for the initial read-only audit and the Git setup: moving the folders, the `.gitignore`, the `.env.example` files and the baseline commit. After that I moved to **Code0**, a VS Code extension, using **Claude as the AI provider** for everything else.

**How I worked with it**
- Code0 ran in **Normal mode**, so it asked before every edit and every command, and I approved each one.
- `CLAUDE.md` gives the assistant the project context and hard rules:
  - never read or modify `.env` files,
  - make small focused changes,
  - explain every Git command,
  - never push without my OK,
  - never claim a test passed unless it was actually run.
- `.claude/settings.json` blocks reading and editing `.env` files.
- I worked one phase at a time: fix → test → show the diff → wait for my approval → commit. Each fix has its own commit.
- I used Code0's specialist agents for focused jobs (Bug Hunter, Security Reviewer, Test Writer) and the main Code-Zero agent to make the changes.

**Lessons learned**
- **Always verify.** I read every diff before approving it, and checked claims against the code myself. For example, I opened `authMiddleware.js` to confirm how the token is checked, and I opened `.gitignore` when the AI said something was missing.
- **Re-run the checks.** I re-ran `npm test`, tested features in the browser, and did a mutation check: I removed a fix, saw its regression test fail, then restored it.
- **The AI makes mistakes, so check them:**
  - Code0 claimed `client/dist/` wasn't git-ignored. It was, on line 11. Its check was wrong because it tested the path before the folder existed.
  - My prompt said to ask before adding a backend endpoint. Code0 asked in a quick multiple-choice dialog in the middle of its work, which I didn't recognise as the approval step, and went ahead. I reviewed the endpoint, kept it, and asked Code0 to ask in plain chat and wait for my reply next time.
  - Code0's first "after" test for one bug fix still showed the old result. It noticed that its test server hadn't reloaded, restarted it and re-tested, instead of reporting success.
- **Keep a clear line** between what the AI tested and what I verified myself. The activity log below records both.

---

## Code0 activities

### Activity 1: Understanding the architecture

- **Code0 features:** Chat (Code-Zero agent), Code Graph, Git Tree
- **Task given:** explain DevDesk's architecture, the API request flow, JWT authentication and how the models connect. No code changes.
- **What Code0 explained:**
  - The backend layers: routes → middleware → controllers → models.
  - The full path of an "edit task" request, from `Tasks.jsx` to MongoDB.
  - `updateTask`'s field whitelist, which blocks mass assignment.
  - Owner-scoped queries, which prevent IDOR.
  - The JWT flow: bcrypt cost 12, a 1-day token, and middleware that re-checks the user in the database.
  - One weakness: `ProtectedRoute` only checks that a token exists in localStorage.
- **What I verified myself:**
  - `authMiddleware.js` line 24: `User.findById(decoded.id)`, and lines 34–37 set `req.user`.
  - The same line also has `.select("-password")`, so the hash is never loaded. Code0 didn't mention this; I found it myself.
  - `ProtectedRoute.jsx` line 8: it only checks `if (!token || !user)`.
  - `taskController.js` (at that commit, lines 258–264): the `allowedFields` whitelist.
  - `git status` was clean, so Code0 changed no files.
- **Code Graph:**
  - It showed 11 nodes and 14 edges.
  - Server and client are separate clusters that share no code and talk only over HTTP.
  - The graph stayed empty until the repo had a GitHub remote. After I pushed the baseline commit and refreshed, it indexed 40 files.
- **Outcome:** I understand the full request and auth flow, and found one real weakness. It was addressed in Activity 2 with the 401 interceptor.

### Activity 2: Bug hunting and fixing

- **Code0 features:** Bug Hunter specialist agent (finding), Code-Zero agent (fixing)
- **Task given:**
  - Find bugs in `taskController.js`, `projectController.js` and `errorMiddleware.js`: validation, error handling, status codes and data consistency.
  - Then fix the top 4, one at a time: reproduce → fix → re-test → show the diff → wait for my approval.
- **What Code0 found:**
  - 10 bugs. It also confirmed there were no IDOR or mass-assignment problems.
  - Bugs 1–4 matched my earlier Claude Code audit; 6 were new.
- **How Code0 tested:**
  - It ran its own copy of the server on port 5001, leaving my dev server on 5000 alone.
  - It registered a throwaway test user and sent the same requests before and after each fix.
  - It deleted the test user and its data afterwards.
  - For the cascade-delete fix, it counted the tasks directly in MongoDB and confirmed another project's tasks were untouched.
  - Results are in the [bug table](#bugs-fixed-with-beforeafter-evidence).
- **Frontend fix:**
  - An expired token left the user looking logged in. This was from my audit, not Bug Hunter's.
  - Code0 added an Axios response interceptor that logs out on 401 but skips the login request (`7a8ae56`).
- **What I verified myself:**
  - I read every diff before approving it, and I can explain each fix.
  - For the token fix, I edited the token in DevTools. I was redirected to `/login` and localStorage was cleared.
  - A wrong password still showed its error, and normal use didn't log me out.
  - For the empty-description fix, I created a task with only a title in the browser, and it saved.
  - I saw that Code0's first "after" test for the Express 5 fix still showed 500. Code0 found its test server hadn't reloaded, restarted it and re-tested before reporting.
- **Outcome:** 5 bugs fixed, each with before/after evidence and its own commit.

### Activity 3: Building UI components and features

- **Code0 feature:** Code-Zero agent
- **Task given:**
  - **Part A:** a shared navbar layout, a 404 page, redirecting logged-in users away from login and register, and removing unused template files.
  - **Part B:**
    - project progress bars and dashboard stats (in progress, overdue),
    - task search, filter and sort, and overdue badges,
    - loading, empty and error states, success messages and delete confirmations,
    - fixing all ESLint errors, and making the app responsive to 375px.
- **What Code0 built:**
  - `Layout` with a `NavLink` navbar, `GuestRoute`, the `NotFound` page and the `ProjectProgress` component.
  - Shared hooks (`useProjectsAndTasks`, `useTimedMessage`) and `taskStats` utilities.
  - A new `GET /api/tasks` endpoint, so pages make one request instead of one per project.
  - ESLint went from 3 errors and 1 warning to 0.
  - Code0 tested the new endpoint with two throwaway users: each saw only their own tasks, and a request with no token got 401.
- **What I verified myself:**
  - In the browser: navigation and link highlighting, logout, the 404 page, the `/login` redirect, progress bars, the overdue badge, search and filters, delete confirmation, and the phone view (iPhone SE).
  - Code0 claimed `client/dist/` wasn't in `.gitignore`. I opened `.gitignore` and found `dist/` on line 11. Code0 admitted its check was wrong, and no change was needed.
  - My prompt said to ask before adding a backend endpoint. Code0 asked in a quick dialog in the middle of its work, which I didn't recognise as the approval step, and built the endpoint straight away.
  - I reviewed that code: it only returns tasks from projects owned by the logged-in user. I kept it, and told Code0 to ask in plain chat and wait for my reply next time.
- **Outcome:** the app is easy to navigate, shows progress and deadlines, and is responsive. The work went in as separate commits and was pushed.

### Activity 4: Security review

- **Code0 feature:** Security Reviewer specialist agent
- **Task given:** review IDOR, JWT, passwords, input validation, information leaks, CORS, brute-force protection and client-side token storage. Test the important points with two throwaway users. No code changes at first.
- **What Code0 found:** 12 issues.
  - All 11 cross-user (IDOR) attacks failed.
  - JWT tampering was rejected: a wrong secret, `alg: none` and a swapped payload.
  - The most serious issue was a **ReDoS in the email regex**. A crafted 40 KB email made a request take 1,685 ms instead of 3 ms, with no login needed, freezing the API.
  - Others: no brute-force limit, wrong input types causing 500s, raw error messages, open CORS, no security headers, a test route still live, and no startup check for `JWT_SECRET`.
- **Fixes made:** 8 of 12 issues, in 3 commits.

| Commit | Fix | Evidence Code0 reported |
|---|---|---|
| `9e82349` | ReDoS-safe email regex + 254-character limit, string-only auth inputs, startup check for `MONGO_URI` / `JWT_SECRET` (≥ 32 characters) | 40 KB email: ~1.7 s → 400 in 5 ms. `{"$ne": null}`, numbers and arrays on login/register: 500 → 400 |
| `c772237` | Rate limiting with express-rate-limit on login and register (10 per IP per 15 min; successful logins not counted) | 15 wrong passwords: 10 × 401, then 429. Other routes not limited |
| `3119ad3` | CORS limited to the frontend origin, `X-Powered-By` removed, 3 security headers, `/api/test-error` removed, generic 500 messages, readable validation messages | `evil.example` origin no longer allowed. "Title must be at least 3 characters" with no model names |

- **Why a new package for rate limiting:** time windows, IPv6, the headers and memory cleanup are easy to get wrong by hand, so I accepted `express-rate-limit`.
- **What I verified myself:**
  - I restarted my own server after `9e82349`. It started fine, so my secret is long enough, and login still worked in the browser.
  - After the CORS change, the real app still worked in the browser.
  - The new validation message appeared for a 2-letter task title.
- **Accepted as known limitations:** the validation differences between create and update, the token in localStorage, user enumeration, and logout not revoking the token. They're listed under [Known limitations](#known-limitations).
- **Outcome:** 8 of 12 findings fixed in 3 commits. The remaining 4 are documented.

### Activity 5: Automated tests

- **Code0 feature:** Test Writer specialist agent
- **Task given:** plan and write Jest + Supertest API tests (auth, CRUD, validation, cross-user access, regression tests for the fixed bugs, the rate limit) using a test database separate from my real data, plus a Postman collection.
- **Test database:** **mongodb-memory-server**, a throwaway MongoDB in memory.
  - Code0 compared it with a separate Atlas test database and recommended it.
  - I agreed: tests can never touch my real Atlas data, need no secrets, and start clean every run. With a separate Atlas database, one typo in a connection string could wipe real data.
  - A safety check refuses any database that isn't on `127.0.0.1`.
- **Design:** `server.js` was split into `app.js` (the exported Express app) and `server.js` (dotenv, the database connection and `listen`), so Supertest can test the app without loading `.env`.
- **Results:** 87 tests in 6 files, all passing (breakdown under [Testing](#testing)).
- **Problems Code0 hit and fixed:**
  - The MongoDB driver loads Node's `os` module with a dynamic import, which Jest blocks. Code0 fixed this in `tests/setup.js` only.
  - A bug in its own test data (rows of different lengths) made 5 tests hang.
- **What I verified myself:**
  - I ran `npm test` myself: 87 passed.
  - Mutation check: I commented out `Task.deleteMany` and the regression test failed. I restored it, all 87 passed again, and `git diff` was empty.
  - `npm run dev` still connects to Atlas, and the app still works after the `app.js` split.
- **Also created:** `docs/DevDesk.postman_collection.json` (14 requests, with the token saved automatically after login).

---

## Known limitations

- **Not deployed.** It runs locally only. Deploying needs `app.set("trust proxy", 1)`, so the rate limiter sees real client IPs behind a proxy, plus a production `CLIENT_URL`.
- **Create and update validate differently.** Project and task updates skip the controller's type checks and rely on Mongoose. For example, a numeric project name is saved as text on update, but rejected on create.
- **The JWT is stored in localStorage**, so an XSS bug could read it. The security review found no XSS sinks, and React escapes output.
- **User enumeration.** Register returns 409 for an existing email, and login timing differs when the email doesn't exist.
- **Logout doesn't revoke the token.** It stays valid until it expires (24 hours).
- **Deleting a project isn't atomic.** The project and its tasks are deleted in two separate operations, so if the second one failed, orphaned tasks could remain.
- **`ProtectedRoute` only checks that a token exists** in the browser. The server still verifies every request, and the 401 interceptor logs the user out.
- **The rate limiter keeps its counts in memory**, so they reset when the server restarts and aren't shared between server instances.
- **No pagination.** List endpoints return every project and task the user has.
- **The `role` field exists** (`admin` / `developer`), but there are no role-based features yet.
- **No automated frontend tests.** Only the API has automated tests; the UI was tested by hand in the browser.

---

## Future improvements

- **Deployment:** host the API and frontend, set `trust proxy`, `CLIENT_URL` and production environment variables.
- **Safer sessions:** short-lived access tokens with refresh tokens in **httpOnly cookies**, which also allows real logout and token revocation.
- **Transactions for cascade delete:** delete a project and its tasks in one MongoDB transaction.
- **Shared validators:** one validation layer used by both create and update, so the rules can't drift apart.
- **Pagination** (and server-side filtering) for large project and task lists.
