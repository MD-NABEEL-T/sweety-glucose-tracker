# Sweety — Blood Glucose Tracker

A clean, full-stack blood glucose tracking web application built for the **Junior Full Stack Developer – JavaScript & AI** technical assignment at **Kenpath**.

> **Disclaimer:** Sweety is a personal blood glucose tracking log only. It does **not** provide medical diagnosis, treatment recommendations, or health claims.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [PostgreSQL Database Setup](#postgresql-database-setup)
- [Environment Variable Setup](#environment-variable-setup)
- [Prisma Migrations & Seed Data](#prisma-migrations--seed-data)
- [Running the Application](#running-the-application)
- [Running Tests](#running-tests)
- [Demo Credentials](#demo-credentials)
- [API Endpoints](#api-endpoints)
- [Validation Rules](#validation-rules)
- [Assumptions & Limitations](#assumptions--limitations)
- [Possible Improvements](#possible-improvements)
- [Suggested Git Commit Plan](#suggested-git-commit-plan)

---

## Project Overview

Sweety enables registered users to securely log up to **four blood glucose readings per day** across structured daily time slots (`Morning (fasting)`, `After breakfast`, `After lunch`, and `After dinner`), manage their history, and review accurate daily, month-to-date, and previous-month summary reports.

All data is persisted in PostgreSQL via Prisma ORM, authenticated with JWTs and bcrypt password hashing, and strictly scoped to the authenticated user.

---

## Features

### Authentication & Security
- User registration (`name`, `email`, `password`) and login (`email`, `password`)
- Secure password hashing with `bcrypt`
- Stateless JWT authentication with protected backend APIs and protected frontend routes
- Logout functionality clearing client session state
- `passwordHash` is never returned in any API response
- `userId` is always derived from the verified JWT — client-supplied IDs are ignored
- Strict ownership checks ensure users can only view, edit, delete, or report on their own readings

### Blood Glucose Readings (Full CRUD)
- Log readings with **date** (`YYYY-MM-DD`), **time slot**, and **value (mg/dL)**
- Four allowed time slots:
  1. Morning (fasting) (`MORNING_FASTING`)
  2. After breakfast (`AFTER_BREAKFAST`)
  3. After lunch (`AFTER_LUNCH`)
  4. After dinner (`AFTER_DINNER`)
- View full history with date-range, slot filter, and pagination (`page`, `limit`)
- Edit existing readings safely (editing does not double-count against the 4-reading limit)
- Delete readings with a confirmation dialog

### Reports
1. **Daily Report** — Readings for the selected date with highest, lowest, average (rounded to 1 decimal place), total count, and slot-ordered list.
2. **Month-to-Date Report** — Summary from the 1st of the selected month through the selected date, including an interactive daily average trend chart.
3. **Previous Month Report** — Full previous calendar month (handles year rollover and leap years automatically) with summary stats and trend chart.
- Friendly empty states whenever a date or period has no readings (no errors or misleading zero stats).

### Concurrency & Timezone Safety
- Unique database constraint on `(user_id, date, slot)`
- Transaction-scoped PostgreSQL advisory lock (`pg_advisory_xact_lock`) preventing concurrent requests from exceeding 4 readings per day
- PostgreSQL `CHECK (value >= 40 AND value <= 600)` constraint for defense in depth
- Pure `YYYY-MM-DD` date strings stored in PostgreSQL `DATE` columns via UTC midnight to eliminate timezone-shift bugs

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, PostgreSQL, Prisma ORM, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, Morgan
- **Testing:** Jest, Supertest
- **Language:** JavaScript (ES2022/CommonJS & ESM) throughout

---

## Project Structure

```text
sweety-glucose-tracker/
├── .gitignore
├── package.json
├── README.md
├── backend/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.js
│   │   └── migrations/
│   │       ├── migration_lock.toml
│   │       └── 20261229000000_init/
│   │           └── migration.sql
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/          # env.js, prisma.js
│   │   ├── constants/       # readingConstants.js
│   │   ├── controllers/     # auth, reading, report controllers
│   │   ├── middleware/      # authMiddleware, errorHandler, notFound
│   │   ├── routes/          # auth, reading, report, index routes
│   │   ├── services/        # auth, reading, report services
│   │   ├── utils/           # apiError, dateUtils, jwt, password
│   │   └── validators/      # auth, reading, report validators
│   └── tests/
│       ├── setupEnv.js
│       ├── unit/            # Isolated Jest + Supertest + mocked Prisma tests
│       └── integration/     # Full PostgreSQL integration tests
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/             # Axios client + auth, reading, report API modules
        ├── components/      # common, layout, readings, reports UI components
        ├── constants/       # Slot metadata & validation bounds
        ├── context/         # AuthContext
        ├── pages/           # All 9 required pages + NotFoundPage
        └── utils/           # Date & form validation utilities
```

---

## Prerequisites

- **Node.js** v18 or higher (tested with v22.14.0)
- **npm** v9 or higher
- **PostgreSQL** v14 or higher (running locally or via Docker / hosted instance)

---

## Installation

From the repository root:

```bash
# Install backend dependencies
npm --prefix backend install

# Install frontend dependencies
npm --prefix frontend install
```

*(On Windows PowerShell where script execution policy restricts `npm.ps1`, use `npm.cmd` and `npx.cmd`.)*

---

## PostgreSQL Database Setup

Create two databases — one for local development and one isolated database for integration tests:

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

You can run these statements using `psql`, pgAdmin, or your preferred PostgreSQL client.

---

## Environment Variable Setup

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your credentials and secret:

```bash
cp backend/.env.example backend/.env
```

Required variables:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port for the Express API server | `5000` |
| `NODE_ENV` | Runtime environment (`development`, `production`, `test`) | `development` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string for app database (pooled URL on Neon) | `postgresql://postgres:password@localhost:5432/sweety_db?schema=public` |
| `DATABASE_URL_UNPOOLED` | Direct/unpooled PostgreSQL connection string for Prisma migrations | `postgresql://postgres:password@localhost:5432/sweety_db?schema=public` |
| `TEST_DATABASE_URL` | Isolated PostgreSQL connection string for integration tests | `postgresql://postgres:password@localhost:5432/sweety_test_db?schema=public` |
| `JWT_SECRET` | Strong random secret used to sign JWTs | *(generate 32+ random bytes)* |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt hash cost factor | `10` |
| `APP_TIMEZONE` | Optional IANA timezone for determining "today" | `Asia/Kolkata` |

Generate a strong `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
```

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for backend API calls | `http://localhost:5000/api` |

---

## Prisma Migrations & Seed Data

From the `backend/` directory:

```bash
# 1. Generate Prisma Client
npx prisma generate

# 2. Apply existing migrations to the development database
npx prisma migrate deploy

# 3. (Optional, for local schema changes)
npx prisma migrate dev

# 4. Seed demo user and realistic sample readings
npm run seed
```

To prepare the isolated test database for integration tests:

```bash
# Windows PowerShell
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/sweety_test_db?schema=public"
npx prisma migrate deploy

# macOS / Linux
DATABASE_URL="postgresql://postgres:password@localhost:5432/sweety_test_db?schema=public" npx prisma migrate deploy
```

The seed script is idempotent (`skipDuplicates: true`) and generates realistic sample readings across the previous calendar month and current month-to-date, leaving 2 slots open today so reviewers can immediately test adding new readings.

---

## Running the Application

Start both servers in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
cd frontend
npm run dev
```

For production frontend build:

```bash
cd frontend
npm run build
npm run preview
```

---

## Running Tests

### 1. Unit & API Suite (no PostgreSQL required)

Runs Jest + Supertest against the Express app using an isolated in-memory mock Prisma layer to verify authentication, validation error messages, user isolation, pagination, edit/delete rules, and report calculations:

```bash
cd backend
npm run test:unit
```

### 2. Full PostgreSQL Integration Suite

Requires `TEST_DATABASE_URL` pointing to a migrated, isolated PostgreSQL test database (refuses to run if `TEST_DATABASE_URL === DATABASE_URL`):

```bash
cd backend
npm run test:integration
```

### 3. All Tests

```bash
cd backend
npm test
```

---

## Demo Credentials

After running `npm run seed`:

- **Name:** Demo Patient
- **Email:** `demo@sweety.app`
- **Password:** `Demo@12345`

---

## API Endpoints

All endpoints return structured JSON. Errors follow:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Value must be between 40 and 600 mg/dl.",
    "details": {
      "value": "Value must be between 40 and 600 mg/dl."
    }
  }
}
```

### Health Check
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API status check |

### Authentication
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Get authenticated user profile |

### Readings
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/readings` | Bearer JWT | Add a reading (`date`, `slot`, `value`) |
| `GET` | `/api/readings` | Bearer JWT | List readings (filters: `date`, `startDate`, `endDate`, `slot`, `page`, `limit`) |
| `GET` | `/api/readings/:id` | Bearer JWT | Get a single reading owned by the user |
| `PUT` | `/api/readings/:id` | Bearer JWT | Update an existing reading |
| `DELETE` | `/api/readings/:id` | Bearer JWT | Delete a reading |

### Reports
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Bearer JWT | Daily summary stats and ordered readings |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Bearer JWT | Month start through selected date summary & daily trend |
| `GET` | `/api/reports/previous-month?date=YYYY-MM-DD` | Bearer JWT | Entire previous calendar month summary & daily trend |

---

## Validation Rules

Enforced on **both** frontend and backend (with database constraints as a final safety net):

| Rule | Error Message |
|---|---|
| Glucose value required | `Please enter a glucose value.` |
| Whole number between 40 and 600 | `Value must be between 40 and 600 mg/dl.` |
| One reading per slot per day | `You already have a/an [slot] reading for this date.` |
| Max 4 readings per day | `You can add only 4 readings per day.` |
| Future dates not allowed | `Date cannot be in the future.` |

---

## Assumptions & Limitations

1. **Units:** All readings are stored and displayed strictly in `mg/dL`.
2. **Timezone for "today":** The backend uses `APP_TIMEZONE` if configured, or falls back to the server's local timezone when validating future dates.
3. **Token storage:** JWT is stored in `localStorage` for simplicity in this SPA setup; for higher-security production deployments, `httpOnly`, `Secure`, `SameSite` cookies are recommended.
4. **No medical advice:** Readings are displayed neutrally without target-range classification, diagnosis, or recommendations.

---

## Possible Improvements

- Move JWT transport to `httpOnly` + `Secure` cookies with refresh token rotation
- Add CSV/PDF export for daily and monthly reports
- Add Docker Compose configuration for one-command local PostgreSQL + API + frontend startup
- Add React Testing Library + Vitest/Jest component tests for forms and protected routes
- Add server-side rate limiting on auth endpoints (`express-rate-limit`)

---

## Suggested Git Commit Plan

1. `chore: initialize repository structure, gitignore, and root scripts`
2. `feat(backend): configure Express app, Prisma schema, and SQL migration`
3. `feat(backend): implement JWT authentication and bcrypt password hashing`
4. `feat(backend): implement readings CRUD, validation, and concurrency locks`
5. `feat(backend): implement daily, month-to-date, and previous-month reports`
6. `feat(frontend): scaffold Vite + Tailwind CSS healthcare UI and auth flow`
7. `feat(frontend): add dashboard, reading forms, history, and report pages`
8. `test(backend): add unit and PostgreSQL integration test suites`
9. `chore(seed): add idempotent demo user and sample readings seed script`
10. `docs: add comprehensive README and .env.example files`
