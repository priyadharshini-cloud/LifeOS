-- =============================================================================
-- LifeOS - Personal Life Management System
-- Normalized PostgreSQL Schema (Phase 1)
-- =============================================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    full_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    currency        VARCHAR(10)  NOT NULL DEFAULT 'INR',
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Expense Categories Table (user_id NULL = system default category)
CREATE TABLE IF NOT EXISTS expense_categories (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(60)  NOT NULL,
    is_default      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expense_categories_user ON expense_categories(user_id);

-- Seed Default Expense Categories (idempotent insert)
INSERT INTO expense_categories (user_id, name, is_default)
SELECT NULL, cat_name, TRUE
FROM (VALUES
    ('Food'),
    ('Transportation'),
    ('Shopping'),
    ('Education'),
    ('Entertainment'),
    ('Healthcare'),
    ('Bills'),
    ('Travel'),
    ('Other')
) AS defaults(cat_name)
WHERE NOT EXISTS (
    SELECT 1 FROM expense_categories ec
    WHERE ec.is_default = TRUE AND ec.name = defaults.cat_name
);

-- 3. Tasks Table (Module 1 - Daily Planner)
CREATE TABLE IF NOT EXISTS tasks (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(150) NOT NULL,
    description     TEXT,
    task_date       DATE         NOT NULL,
    task_time       TIME,
    priority        VARCHAR(15)  NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    status          VARCHAR(20)  NOT NULL CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
    category        VARCHAR(60)  NOT NULL DEFAULT 'General',
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON tasks(user_id, task_date);
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);

-- 4. Routines Table (Module 1 - Morning / Afternoon / Evening)
CREATE TABLE IF NOT EXISTS routines (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(150) NOT NULL,
    time_of_day         VARCHAR(20)  NOT NULL CHECK (time_of_day IN ('MORNING', 'AFTERNOON', 'EVENING')),
    routine_time        TIME,
    is_completed_today  BOOLEAN      NOT NULL DEFAULT FALSE,
    last_completed_date DATE,
    created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_routines_user ON routines(user_id);

-- 5. Income Table (Module 2A)
CREATE TABLE IF NOT EXISTS income (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source          VARCHAR(120)   NOT NULL,
    amount          NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    income_date     DATE           NOT NULL,
    description     TEXT,
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_income_user_date ON income(user_id, income_date);

-- 6. Expenses Table (Module 2B)
CREATE TABLE IF NOT EXISTS expenses (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id     BIGINT         NOT NULL REFERENCES expense_categories(id) ON DELETE RESTRICT,
    title           VARCHAR(150)   NOT NULL,
    amount          NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    expense_date    DATE           NOT NULL,
    notes           TEXT,
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);

-- 7. Budgets Table (Module 2E)
CREATE TABLE IF NOT EXISTS budgets (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id     BIGINT         NOT NULL REFERENCES expense_categories(id) ON DELETE CASCADE,
    month_year      VARCHAR(7)     NOT NULL, -- Format: YYYY-MM
    limit_amount    NUMERIC(12, 2) NOT NULL CHECK (limit_amount > 0),
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, category_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets(user_id, month_year);

-- 8. Subscriptions Table (Module 2D)
CREATE TABLE IF NOT EXISTS subscriptions (
    id                BIGSERIAL PRIMARY KEY,
    user_id           BIGINT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name              VARCHAR(120)   NOT NULL,
    provider          VARCHAR(120)   NOT NULL,
    category          VARCHAR(60)    NOT NULL,
    billing_cycle     VARCHAR(15)    NOT NULL CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
    price             NUMERIC(12, 2) NOT NULL CHECK (price > 0),
    start_date        DATE           NOT NULL,
    next_payment_date DATE           NOT NULL,
    payment_method    VARCHAR(80),
    status            VARCHAR(20)    NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
    notes             TEXT,
    created_at        TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_status ON subscriptions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_payment ON subscriptions(user_id, next_payment_date);

-- 9. Diary Entries Table (Module 3 - Personal Digital Diary)
CREATE TABLE IF NOT EXISTS diary_entries (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_date      DATE         NOT NULL,
    title           VARCHAR(180) NOT NULL,
    content         TEXT         NOT NULL,
    mood            VARCHAR(40),
    tags            VARCHAR(255),
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_diary_user_date ON diary_entries(user_id, entry_date);
