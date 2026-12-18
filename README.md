# LifeOS – Personal Life Management System

**Live Website:** https://lifeos-web-ue0i.onrender.com/

**LifeOS** is a full-stack personal life management platform built with **React**, **Java Spring Boot**, **Spring Security (JWT + BCrypt)**, **PostgreSQL**, and an optional **local Ollama AI assistant**. It brings daily planning, routines, personal finance, diary entries, calendar tracking, analytics, and AI-assisted insights into one unified, account-scoped workspace.

---

## Logical Idea & Problem Statement

In everyday life, people scatter their personal data across separate tools—a to-do app for tasks, spreadsheets for expenses, a notes app for journaling, and another app for calendar reminders. Because these tools are disconnected, it is difficult to get a unified view of daily life.

**LifeOS solves this by connecting all personal workflows around a single user account and a shared relational data model:**
- **Single Source of Truth:** Dated tasks, routines, diary entries, and subscription renewal dates are stored once in PostgreSQL and dynamically aggregated into the **Calendar** and **Dashboard**—without duplicating data into separate tables.
- **Actionable Financial Visibility:** Income, expenses, category budgets, and recurring subscriptions share the same financial domain, powering real-time **Reports & Analytics**.
- **Privacy-First AI Context:** The **Private AI Assistant** reads bounded, user-scoped context (tasks, routines, transactions, budgets, subscriptions, diary excerpts, and upcoming calendar items) and runs inference locally via **Ollama** without storing chat history on the server.

---

## System Architecture

```text
┌──────────────────────┐      HTTPS / JSON (JWT)       ┌───────────────────────────────────┐
│   React + Vite SPA   │ ────────────────────────────▶ │   Java Spring Boot REST API       │
│  (Axios + Recharts)  │ ◀──────────────────────────── │   Spring Security (JWT + BCrypt)  │
└──────────────────────┘                               └───────────┬───────────────┬───────┘
                                                                   │               │
                                                      JPA / JDBC   │               │ Local HTTP
                                                                   ▼               ▼
                                                       ┌──────────────────┐  ┌──────────────┐
                                                       │    PostgreSQL    │  │    Ollama    │
                                                       │   (lifeos_db)    │  │ (llama3.2:3b)│
                                                       └──────────────────┘  └──────────────┘
```

### Key Technical Highlights
- **Authentication & Security:** Stateless JWT authentication (`jjwt`), BCrypt password hashing, and server-side Google Identity Services ID token verification. Every API query is strictly scoped to the authenticated user.
- **Database Design:** Relational PostgreSQL schema (`users`, `tasks`, `routines`, `income`, `expenses`, `expense_categories`, `budgets`, `subscriptions`, `diary_entries`) with Hibernate ORM / JPA and JDBC workspace operations.
- **Data Visualization:** Interactive cash-flow, category-spending, and task-completion charts built with **Recharts**.
- **Containerized Backend:** Ready for cloud deployment via `backend/Dockerfile`, with environment-driven configuration for production secrets and database credentials.

---

## Core Modules

- **Landing & Authentication:** Account registration, email/password login, optional Google Sign-In, and JWT-protected routes.
- **Dashboard:** Daily overview with quick navigation and a one-click **Sample Workspace Data** loader for instant previewing.
- **Daily Planner:** Task management with priorities and completion tracking, alongside recurring daily routines.
- **Finance:** Income and expense tracking, monthly category budgets, and recurring subscription management.
- **Personal Diary:** Private dated journal entries with mood tracking, tags, and search.
- **Calendar:** Monthly view combining tasks, routines, diary entries, and subscription renewal dates.
- **Reports & Analytics:** Date-filtered income vs. expenses, monthly cash flow, category spending breakdown, active subscription costs, and task completion analytics.
- **Private AI Assistant:** Read-only local Ollama assistant (`llama3.2:3b`) grounded in the signed-in user's workspace data.
- **Profile & Settings:** Display name, preferred currency, and password management.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router DOM, Axios, Recharts, Lucide React |
| **Backend** | Java 17, Spring Boot 3.4.1, Spring Web, Spring Data JPA, Spring Security, Hibernate ORM, Maven |
| **Database** | PostgreSQL |
| **Local AI** | Ollama (`llama3.2:3b`) |

---

## Project Structure

```text
LifeOS/
├── backend/                 # Java Spring Boot REST API & Dockerfile
│   └── src/main/java/com/lifeos/
│       ├── controller/      # Auth, Dashboard, Workspace, Report, Assistant, Health
│       └── service/         # Business logic, JWT, Google Identity, Ollama integration
├── database/
│   └── schema.sql           # PostgreSQL relational schema
├── frontend/                # React + Vite SPA
│   └── src/pages/           # Landing, Login, Register, Dashboard, Planner, Finance, Diary, Calendar, Reports, Assistant, Settings
├── package.json             # Root launcher scripts
└── run-local.ps1            # Unified local startup script
```

---

## Running Locally

### Prerequisites
- **Java 17+**, **Maven**, **Node.js**, and **PostgreSQL**
- *(Optional)* **Ollama** with `llama3.2:3b` pulled for the AI Assistant

### Setup & Launch
1. **Create the database and apply the schema:**
   ```powershell
   createdb -U postgres lifeos_db
   psql -U postgres -d lifeos_db -f .\database\schema.sql
   ```
2. **Start the backend and frontend together:**
   ```powershell
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## Authors

- **Priyadharshini M** – CSE  
- **Priya Dharshini R** – Aeronautical Engineering  
*Sathyabama Institute of Science and Technology*
