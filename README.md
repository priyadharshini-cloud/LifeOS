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
## Screenshots
<img width="1890" height="1017" alt="Screenshot 2026-12-23 110608" src="https://github.com/user-attachments/assets/e2fbdf17-fab0-4763-8a33-4745caea1584" />
<img width="1876" height="1020" alt="Screenshot 2026-12-23 110729" src="https://github.com/user-attachments/assets/ebb3845c-0b54-4751-8644-b7099360f091" />
<img width="1897" height="1030" alt="Screenshot 2026-12-23 111123" src="https://github.com/user-attachments/assets/7be70064-8817-4037-ae7e-d1805bf0c00a" />
<img width="1885" height="1026" alt="Screenshot 2026-12-23 111249 - Copy (2)" src="https://github.com/user-attachments/assets/7fd49f32-99c2-442b-bb1f-dc0fde48078a" />
<img width="1900" height="1026" alt="Screenshot 2026-12-23 112016" src="https://github.com/user-attachments/assets/40d0d480-12e0-4f5d-bddd-67bdb878b810" />
<img width="1887" height="1017" alt="Screenshot 2026-12-23 112049" src="https://github.com/user-attachments/assets/4d5d7736-13ec-40e1-b3db-3c45cd388212" />
<img width="1896" height="1027" alt="Screenshot 2026-12-23 112157" src="https://github.com/user-attachments/assets/fddb84b8-d0d3-4053-b5d5-95ebf2870099" />
<img width="1877" height="1022" alt="Screenshot 2026-12-23 112119" src="https://github.com/user-attachments/assets/03c33fd4-45d0-4b28-9d00-bd8967fe774c" />
<img width="1912" height="1018" alt="Screenshot 2026-12-23 112256" src="https://github.com/user-attachments/assets/34535bc4-ddc8-4e34-b2d4-c9f3739e5c2b" />
<img width="1907" height="1022" alt="Screenshot 2026-12-23 112343" src="https://github.com/user-attachments/assets/2d9f9aa8-87b0-42d5-8f73-a8d46db8c9b6" />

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
