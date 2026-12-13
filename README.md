# LifeOS – Personal Life Management System

A full-stack personal management application built step by step with **React.js**, **Java Spring Boot**, **Spring Security (JWT + BCrypt)**, and **PostgreSQL**.

## Tech Stack
- **Frontend:** React.js, JavaScript, HTML5, CSS3, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Java, Spring Boot, Spring Web, Spring Data JPA, Spring Security, Spring Boot Validation, Maven
- **Database:** PostgreSQL, Hibernate ORM

## Run locally

1. Install Java 17 or newer, Maven, Node.js, and PostgreSQL, and make sure PostgreSQL is running.
2. Create the `lifeos_db` database and apply [`database/schema.sql`](./database/schema.sql). For example, from the repository root in PowerShell:

   ```powershell
   createdb -U postgres lifeos_db
   psql -U postgres -d lifeos_db -f .\database\schema.sql
   ```

   If `createdb` or `psql` is not on `PATH`, create the database and run the schema in pgAdmin instead.
3. From the repository root, start the frontend and backend together:

   ```powershell
   npm run dev
   ```

   The first time, enter the PostgreSQL password when prompted. LifeOS stores it encrypted with Windows DPAPI for your Windows account; subsequent starts need only `npm run dev`. The launcher checks whether PostgreSQL is listening on `localhost:5432` and tries to start its Windows service if needed. It then runs the backend and Vite together in this terminal. Keep the terminal open while using the site; press `Ctrl+C` to stop both application services.

Open the website at `http://localhost:5173`. LifeOS keeps that port fixed; it will not silently move to `5174`. If you run `npm run dev` again while a healthy LifeOS frontend and backend with the current assistant feature are already running, the launcher detects and reuses them. If the backend is an older build, stop the old frontend/backend terminal with `Ctrl+C` and rerun `npm run dev` so the new routes load. The browser sends `/api` requests through Vite to the backend at `localhost:8080`, so you only need to open the frontend URL. The backend health check is at `http://localhost:8080/api/health`. PostgreSQL must have the `lifeos_db` database and schema from step 2. The temporary JWT key means active sessions will need to sign in again after restarting the backend. For deployments, configure a persistent, randomly generated `JWT_SECRET` and database credentials through the environment.

## Google sign-in setup

Google sign-in is optional; email and password sign-in continue to work without it. To enable it locally:

1. In the [Google Cloud Console](https://console.cloud.google.com/), create or select a project, configure the OAuth consent screen, and create an OAuth client ID with application type **Web application**.
2. In the OAuth client, add exactly `http://localhost:5173` under **Authorized JavaScript origins**. Open LifeOS using that same address; `127.0.0.1`, `localhost:5174`, and `localhost:5173` are different origins. Do not add the backend's `localhost:8080` address as the website origin.
3. Your Google Web client ID is configured in the Git-ignored `frontend/.env.local`. If it is not configured, run `npm run dev` and enter it once when prompted; LifeOS saves it locally and passes the same ID to Vite and Spring Boot. You do not need to enter it again. If you prefer to set it manually:

   ```powershell
   Copy-Item .\frontend\.env.example .\frontend\.env.local
   notepad .\frontend\.env.local
   ```

   Replace the example value with your client ID, keeping the variable name `VITE_GOOGLE_CLIENT_ID`. The launcher reads that one value and supplies it to both services. Restart LifeOS after changing the file. If `npm run dev` reports that an already-running session started before the ID was configured, stop the old frontend and backend terminals with `Ctrl+C`, then run it again.

The frontend client ID is public by design; never put a Google client secret in frontend code. For production, configure the frontend and backend environment variables through their deployment settings.
4. On the login page, the Google Identity Services button obtains a signed ID token from Google. The frontend sends that token to `POST /api/auth/google`; the backend verifies the token signature, audience, and verified-email claim before finding or creating the LifeOS account and issuing its normal JWT.

An existing LifeOS account with the same verified email address is used; otherwise, a new account is created. No database schema change is required.

### Google sign-in troubleshooting

- If the login page says a Google client ID is needed, check that `frontend/.env.local` contains `VITE_GOOGLE_CLIENT_ID=...`, then stop and restart LifeOS from the project root with `npm run dev`.
- If Google says the origin is not allowed, open exactly `http://localhost:5173` and add that exact origin to **Authorized JavaScript origins** for the same Web client.
- If port 5173 is already in use, stop the old frontend process before starting LifeOS again. Vite is configured to fail rather than switch to another port, because a port change breaks the exact-origin match Google requires.
- If backend health is unavailable, check the backend output in the `npm run dev` terminal and verify PostgreSQL is running with the `lifeos_db` schema.

These errors used to recur because PowerShell `$env:` values belong to a terminal process and disappear in a new terminal, Vite reads its client ID when it starts, and the frontend and backend must use the same OAuth client. Google also matches the browser origin including the port. The local config file, shared launcher, and fixed Vite port keep these values aligned.

## Sample workspace data

After signing in, use the sample-data button on the dashboard to add a small preview to your account. It includes a few tasks and routines across nearby days, monthly income, a home-rent payment, groceries, local transport, a train booking, category budgets, five example subscriptions, and two diary entries. Sample financial values and subscription prices are illustrative—replace them with your own details.

The loader uses the existing tables in `lifeos_db`, attaches every row to the signed-in user, and skips matching records if run again. It can add missing examples to an account that already has the older sample set; existing records are not updated or removed. It does not create another database. Calendar entries are assembled from dated tasks, routines, diary entries, and subscription renewals; no separate calendar table is needed.

## Current modules

- **Authentication:** Registration, login, JWT-protected routes, and account-scoped data.
- **Dashboard:** A simple daily overview with links to each feature; subscription details stay inside Finance.
- **Daily Planner:** Add and complete tasks, set priorities, and manage daily routines.
- **Finance:** Record income and expenses, set monthly category budgets, and manage subscriptions in one area.
- **Personal Diary:** Create, search, and remove private dated entries with mood and tags.
- **Calendar:** Browse the month and view tasks, routines, diary entries, and subscription renewal dates.
- **Private AI Assistant:** Ask questions about your own planner, routines, recent transactions, budgets, subscriptions, diary excerpts, and upcoming calendar items using a local Ollama model. Context queries are scoped to the signed-in user; chats are not stored by the backend. Model inference runs locally when Ollama is installed and available at `localhost:11434`. Health responses are general information, not medical advice.
- **Reports & Analytics:** Review date-filtered income and expenses, monthly cash flow, spending by category, active subscription costs, and task completion. Report data is scoped to the signed-in user and date ranges are limited to five years.
- **Profile & Settings:** Update your display name and preferred currency, or change an email/password account password after confirming the current password. Email addresses are read-only; Google-only accounts manage their password through Google.

### Local AI assistant

After installing Ollama, download and verify the model once:

```powershell
ollama pull llama3.2:3b
ollama list
```

The backend calls Ollama at `http://localhost:11434`; it does not use a hosted AI API. Configure `OLLAMA_BASE_URL` only to a trusted local endpoint. The assistant is read-only and sends the current user's bounded LifeOS context with each question. Chats are not stored by the backend. Replies are kept brief to reduce CPU inference time, and Ollama keeps the model warm for 15 minutes after a request. The first reply can still take longer on a CPU-only computer; a supported GPU or smaller local model may respond faster. Diary excerpts are sensitive; do not use the assistant on a shared or untrusted computer. The local model and its one-time download are subject to their own license.

On Windows, if `ollama` is not recognized in an already-open terminal after installation, restart VS Code so it receives the updated PATH. The launcher can start the local Ollama API when the runtime is installed; the model must still be downloaded before assistant responses work.
