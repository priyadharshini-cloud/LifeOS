package com.lifeos.service;

import com.lifeos.dto.WorkspaceDtos.BudgetRequest;
import com.lifeos.dto.WorkspaceDtos.DiaryRequest;
import com.lifeos.dto.WorkspaceDtos.ExpenseRequest;
import com.lifeos.dto.WorkspaceDtos.IncomeRequest;
import com.lifeos.dto.WorkspaceDtos.RoutineRequest;
import com.lifeos.dto.WorkspaceDtos.SubscriptionRequest;
import com.lifeos.dto.WorkspaceDtos.TaskRequest;
import com.lifeos.entity.User;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class WorkspaceService {

    private static final int MAX_CALENDAR_RANGE_DAYS = 93;
    private static final List<String> SAMPLE_CATEGORIES = List.of("Food", "Bills", "Transportation", "Travel");

    private final NamedParameterJdbcTemplate jdbc;
    private final AuthService authService;

    public WorkspaceService(NamedParameterJdbcTemplate jdbc, AuthService authService) {
        this.jdbc = jdbc;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getPlanner(String email, LocalDate from, LocalDate to) {
        Long userId = userId(email);
        LocalDate start = from == null ? LocalDate.now().minusDays(7) : from;
        LocalDate end = to == null ? LocalDate.now().plusDays(14) : to;
        validateRange(start, end);

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", start)
                .addValue("to", end);
        List<Map<String, Object>> tasks = jdbc.queryForList("""
                SELECT id, title, description, task_date, task_time, priority, status, category
                FROM tasks
                WHERE user_id = :userId AND task_date BETWEEN :from AND :to
                ORDER BY task_date, task_time NULLS LAST, id
                """, params);
        List<Map<String, Object>> routines = jdbc.queryForList("""
                SELECT id, title, time_of_day, routine_time,
                       (is_completed_today AND last_completed_date = CURRENT_DATE) AS is_completed_today
                FROM routines
                WHERE user_id = :userId
                ORDER BY CASE time_of_day WHEN 'MORNING' THEN 1 WHEN 'AFTERNOON' THEN 2 ELSE 3 END,
                         routine_time NULLS LAST, id
                """, params);
        return Map.of("tasks", tasks, "routines", routines, "from", start, "to", end);
    }

    @Transactional
    public Map<String, Object> createTask(String email, TaskRequest request) {
        Long userId = userId(email);
        String category = request.category() == null || request.category().isBlank()
                ? "General" : request.category().trim();
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("title", request.title().trim())
                .addValue("description", request.description())
                .addValue("taskDate", request.taskDate())
                .addValue("taskTime", request.taskTime())
                .addValue("priority", request.priority())
                .addValue("category", category);
        Long id = jdbc.queryForObject("""
                INSERT INTO tasks (user_id, title, description, task_date, task_time, priority, status, category)
                VALUES (:userId, :title, :description, :taskDate, :taskTime, :priority, 'PENDING', :category)
                RETURNING id
                """, params, Long.class);
        return taskById(userId, id);
    }

    @Transactional
    public void updateTaskStatus(String email, long id, String status) {
        int updated = jdbc.update("""
                UPDATE tasks SET status = :status, updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND user_id = :userId
                """, new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email))
                .addValue("status", status));
        requireUpdated(updated, "Task");
    }

    @Transactional
    public void deleteTask(String email, long id) {
        int deleted = jdbc.update("DELETE FROM tasks WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Task");
    }

    @Transactional
    public Map<String, Object> createRoutine(String email, RoutineRequest request) {
        Long userId = userId(email);
        Long id = jdbc.queryForObject("""
                INSERT INTO routines (user_id, title, time_of_day, routine_time)
                VALUES (:userId, :title, :timeOfDay, :routineTime)
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("title", request.title().trim())
                .addValue("timeOfDay", request.timeOfDay())
                .addValue("routineTime", request.routineTime()), Long.class);
        return routineById(userId, id);
    }

    @Transactional
    public void updateRoutineCompletion(String email, long id, boolean completed) {
        int updated = jdbc.update("""
                UPDATE routines
                SET is_completed_today = :completed,
                    last_completed_date = CASE WHEN :completed THEN CURRENT_DATE ELSE last_completed_date END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND user_id = :userId
                """, new MapSqlParameterSource()
                .addValue("id", id)
                .addValue("userId", userId(email))
                .addValue("completed", completed));
        requireUpdated(updated, "Routine");
    }

    @Transactional
    public void deleteRoutine(String email, long id) {
        int deleted = jdbc.update("DELETE FROM routines WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Routine");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTransactions(String email, LocalDate from, LocalDate to) {
        Long userId = userId(email);
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? LocalDate.now() : to;
        validateRange(start, end);
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id, 'INCOME' AS type, source AS title, amount, income_date AS transaction_date,
                       NULL::text AS category, description AS notes
                FROM income
                WHERE user_id = :userId AND income_date BETWEEN :from AND :to
                UNION ALL
                SELECT e.id, 'EXPENSE' AS type, e.title, e.amount, e.expense_date AS transaction_date,
                       c.name AS category, e.notes
                FROM expenses e
                JOIN expense_categories c ON c.id = e.category_id
                WHERE e.user_id = :userId AND e.expense_date BETWEEN :from AND :to
                ORDER BY transaction_date DESC, id DESC
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", start)
                .addValue("to", end));
        return Map.of("transactions", rows, "from", start, "to", end);
    }

    @Transactional
    public Map<String, Object> createIncome(String email, IncomeRequest request) {
        Long userId = userId(email);
        Long id = jdbc.queryForObject("""
                INSERT INTO income (user_id, source, amount, income_date, description)
                VALUES (:userId, :source, :amount, :incomeDate, :description)
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("source", request.source().trim())
                .addValue("amount", request.amount())
                .addValue("incomeDate", request.incomeDate())
                .addValue("description", request.description()), Long.class);
        return Map.of("id", id, "type", "INCOME", "title", request.source().trim(),
                "amount", request.amount(), "transaction_date", request.incomeDate());
    }

    @Transactional
    public void deleteIncome(String email, long id) {
        int deleted = jdbc.update("DELETE FROM income WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Income record");
    }

    @Transactional
    public Map<String, Object> createExpense(String email, ExpenseRequest request) {
        Long userId = userId(email);
        Long categoryId = categoryId(userId, request.category());
        Long id = jdbc.queryForObject("""
                INSERT INTO expenses (user_id, category_id, title, amount, expense_date, notes)
                VALUES (:userId, :categoryId, :title, :amount, :expenseDate, :notes)
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("categoryId", categoryId)
                .addValue("title", request.title().trim())
                .addValue("amount", request.amount())
                .addValue("expenseDate", request.expenseDate())
                .addValue("notes", request.notes()), Long.class);
        return Map.of("id", id, "type", "EXPENSE", "title", request.title().trim(),
                "category", request.category(), "amount", request.amount(),
                "transaction_date", request.expenseDate());
    }

    @Transactional
    public void deleteExpense(String email, long id) {
        int deleted = jdbc.update("DELETE FROM expenses WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Expense record");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSubscriptions(String email) {
        Long userId = userId(email);
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id, name, provider, category, billing_cycle, price, start_date,
                       next_payment_date, payment_method, status, notes
                FROM subscriptions
                WHERE user_id = :userId
                ORDER BY CASE status WHEN 'ACTIVE' THEN 1 WHEN 'PAUSED' THEN 2 ELSE 3 END,
                         next_payment_date, name
                """, new MapSqlParameterSource("userId", userId));
        return Map.of("subscriptions", rows);
    }

    @Transactional
    public Map<String, Object> createSubscription(String email, SubscriptionRequest request) {
        if (request.nextPaymentDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Next payment date cannot be before the subscription start date.");
        }
        Long userId = userId(email);
        Long id = jdbc.queryForObject("""
                INSERT INTO subscriptions (
                    user_id, name, provider, category, billing_cycle, price, start_date,
                    next_payment_date, payment_method, status, notes
                )
                VALUES (
                    :userId, :name, :provider, :category, :billingCycle, :price, :startDate,
                    :nextPaymentDate, :paymentMethod, 'ACTIVE', :notes
                )
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("name", request.name().trim())
                .addValue("provider", request.provider().trim())
                .addValue("category", request.category().trim())
                .addValue("billingCycle", request.billingCycle())
                .addValue("price", request.price())
                .addValue("startDate", request.startDate())
                .addValue("nextPaymentDate", request.nextPaymentDate())
                .addValue("paymentMethod", request.paymentMethod())
                .addValue("notes", request.notes()), Long.class);
        return subscriptionById(userId, id);
    }

    @Transactional
    public void updateSubscriptionStatus(String email, long id, String status) {
        int updated = jdbc.update("""
                UPDATE subscriptions SET status = :status, updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND user_id = :userId
                """, new MapSqlParameterSource()
                .addValue("id", id)
                .addValue("userId", userId(email))
                .addValue("status", status));
        requireUpdated(updated, "Subscription");
    }

    @Transactional
    public void deleteSubscription(String email, long id) {
        int deleted = jdbc.update("DELETE FROM subscriptions WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Subscription");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getBudgets(String email, String month) {
        Long userId = userId(email);
        YearMonth yearMonth = parseYearMonth(month);
        List<Map<String, Object>> rows = budgetRows(userId, yearMonth);
        return Map.of("budgets", rows, "month", yearMonth.toString());
    }

    @Transactional
    public Map<String, Object> saveBudget(String email, BudgetRequest request) {
        Long userId = userId(email);
        YearMonth yearMonth = parseYearMonth(request.monthYear());
        Long categoryId = categoryId(userId, request.category());
        jdbc.queryForObject("""
                INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
                VALUES (:userId, :categoryId, :monthYear, :limitAmount)
                ON CONFLICT (user_id, category_id, month_year)
                DO UPDATE SET limit_amount = EXCLUDED.limit_amount, updated_at = CURRENT_TIMESTAMP
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("categoryId", categoryId)
                .addValue("monthYear", yearMonth.toString())
                .addValue("limitAmount", request.limitAmount()), Long.class);
        return Map.of("budgets", budgetRows(userId, yearMonth), "month", yearMonth.toString());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDiary(String email, String search) {
        Long userId = userId(email);
        String filter = search == null ? "" : search.trim();
        List<Map<String, Object>> entries = jdbc.queryForList("""
                SELECT id, entry_date, title, content, mood, tags
                FROM diary_entries
                WHERE user_id = :userId
                  AND (:filter = '' OR title ILIKE :pattern OR content ILIKE :pattern OR COALESCE(tags, '') ILIKE :pattern)
                ORDER BY entry_date DESC, id DESC
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("filter", filter)
                .addValue("pattern", "%" + filter + "%"));
        return Map.of("entries", entries);
    }

    @Transactional
    public Map<String, Object> createDiaryEntry(String email, DiaryRequest request) {
        Long userId = userId(email);
        Long id = jdbc.queryForObject("""
                INSERT INTO diary_entries (user_id, entry_date, title, content, mood, tags)
                VALUES (:userId, :entryDate, :title, :content, :mood, :tags)
                RETURNING id
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("entryDate", request.entryDate())
                .addValue("title", request.title().trim())
                .addValue("content", request.content().trim())
                .addValue("mood", request.mood())
                .addValue("tags", request.tags()), Long.class);
        return diaryById(userId, id);
    }

    @Transactional
    public void deleteDiaryEntry(String email, long id) {
        int deleted = jdbc.update("DELETE FROM diary_entries WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId(email)));
        requireUpdated(deleted, "Diary entry");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getCalendar(String email, LocalDate from, LocalDate to) {
        Long userId = userId(email);
        LocalDate start = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate end = to == null ? YearMonth.from(start).atEndOfMonth() : to;
        validateRange(start, end);
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("from", start)
                .addValue("to", end);
        List<Map<String, Object>> events = new ArrayList<>();
        events.addAll(jdbc.queryForList("""
                SELECT id::text AS id, 'TASK' AS type, title, task_date AS event_date,
                       task_time AS event_time, status AS details
                FROM tasks
                WHERE user_id = :userId AND task_date BETWEEN :from AND :to
                """, params));
        events.addAll(jdbc.queryForList("""
                SELECT id::text AS id, 'DIARY' AS type, title, entry_date AS event_date,
                       NULL::time AS event_time, mood AS details
                FROM diary_entries
                WHERE user_id = :userId AND entry_date BETWEEN :from AND :to
                """, params));
        events.addAll(jdbc.queryForList("""
                SELECT id::text AS id, 'SUBSCRIPTION' AS type, name AS title,
                       next_payment_date AS event_date, NULL::time AS event_time,
                       provider || ' · ' || LOWER(billing_cycle) AS details
                FROM subscriptions
                WHERE user_id = :userId AND status = 'ACTIVE'
                  AND next_payment_date BETWEEN :from AND :to
                """, params));

        List<Map<String, Object>> routines = jdbc.queryForList("""
                SELECT id, title, time_of_day, routine_time
                FROM routines
                WHERE user_id = :userId
                """, params);
        for (LocalDate day = start; !day.isAfter(end); day = day.plusDays(1)) {
            for (Map<String, Object> routine : routines) {
                Map<String, Object> event = new LinkedHashMap<>();
                event.put("id", routine.get("id") + "-" + day);
                event.put("type", "ROUTINE");
                event.put("title", routine.get("title"));
                event.put("event_date", day);
                event.put("event_time", routine.get("routine_time"));
                event.put("details", routine.get("time_of_day"));
                events.add(event);
            }
        }
        events.sort(Comparator
                .comparing((Map<String, Object> event) -> String.valueOf(event.get("event_date")))
                .thenComparing(event -> event.get("event_time") == null ? "" : String.valueOf(event.get("event_time"))));
        return Map.of("events", events, "from", start, "to", end);
    }

    @Transactional
    public Map<String, Object> seedDemoData(String email) {
        Long userId = userId(email);
        LocalDate today = LocalDate.now();

        int tasks = seedTasks(userId, today);
        int routines = seedRoutines(userId, today);
        int income = seedIncome(userId, today);
        int expenses = seedExpenses(userId, today);
        int subscriptions = seedSubscriptions(userId, today);
        int diaries = seedDiaryEntries(userId, today);
        int budgets = seedBudgets(userId, today);

        return demoSeedResponse(tasks, routines, income, expenses, subscriptions, diaries, budgets,
                tasks + routines + income + expenses + subscriptions + diaries + budgets == 0
                        ? "Matching sample records already exist. No duplicates were added."
                        : "Sample records were added where missing. Existing records were left unchanged.");
    }

    private Map<String, Object> demoSeedResponse(
            int tasks, int routines, int income, int expenses, int subscriptions, int diaries, int budgets,
            String message) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("tasksAdded", tasks);
        response.put("routinesAdded", routines);
        response.put("incomeAdded", income);
        response.put("expensesAdded", expenses);
        response.put("subscriptionsAdded", subscriptions);
        response.put("diaryEntriesAdded", diaries);
        response.put("budgetsAdded", budgets);
        response.put("message", message);
        return response;
    }

    private int seedTasks(Long userId, LocalDate today) {
        List<TaskSample> samples = List.of(
                new TaskSample("Plan the week and clear my inbox", "Set priorities before the week gets busy.", today.minusDays(1), LocalTime.of(9, 0), "MEDIUM", "COMPLETED", "Planning"),
                new TaskSample("Review weekly priorities", "Choose the three things that matter most today.", today, LocalTime.of(9, 0), "MEDIUM", "COMPLETED", "Planning"),
                new TaskSample("Prepare the weekly project update", "Pull together the latest milestones before the team check-in.", today, LocalTime.of(10, 30), "HIGH", "IN_PROGRESS", "Work"),
                new TaskSample("Take a proper lunch break", "Step away from the screen for a while.", today, LocalTime.of(13, 0), "LOW", "PENDING", "Wellness"),
                new TaskSample("Pick up groceries for dinner", "Get vegetables, fruit, and a few basics.", today, LocalTime.of(18, 0), "MEDIUM", "PENDING", "Personal"),
                new TaskSample("Review next month's budget", "Check recurring payments and set a realistic limit.", today.plusDays(1), LocalTime.of(11, 0), "MEDIUM", "PENDING", "Finance"),
                new TaskSample("Call home after work", "Catch up without trying to multitask.", today.plusDays(1), LocalTime.of(19, 0), "LOW", "PENDING", "Personal")
        );
        String sql = """
                INSERT INTO tasks (user_id, title, description, task_date, task_time, priority, status, category)
                SELECT :userId, :title, :description, :taskDate, :taskTime, :priority, :status, :category
                WHERE NOT EXISTS (
                    SELECT 1 FROM tasks WHERE user_id = :userId AND title = :title AND task_date = :taskDate
                )
                """;
        int added = 0;
        for (TaskSample sample : samples) {
            added += jdbc.update(sql, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("title", sample.title())
                    .addValue("description", sample.description()).addValue("taskDate", sample.date())
                    .addValue("taskTime", sample.time()).addValue("priority", sample.priority())
                    .addValue("status", sample.status()).addValue("category", sample.category()));
        }
        return added;
    }

    private int seedRoutines(Long userId, LocalDate today) {
        List<RoutineSample> samples = List.of(
                new RoutineSample("A few minutes of stretching", "MORNING", LocalTime.of(7, 15), true),
                new RoutineSample("Write down today's top three", "MORNING", LocalTime.of(7, 30), true),
                new RoutineSample("Wind down without screens", "EVENING", LocalTime.of(21, 30), false)
        );
        String sql = """
                INSERT INTO routines (user_id, title, time_of_day, routine_time, is_completed_today, last_completed_date)
                SELECT :userId, :title, :timeOfDay, :routineTime, :completedToday,
                       CASE WHEN :completedToday THEN :today ELSE NULL END
                WHERE NOT EXISTS (
                    SELECT 1 FROM routines WHERE user_id = :userId AND title = :title AND time_of_day = :timeOfDay
                )
                """;
        int added = 0;
        for (RoutineSample sample : samples) {
            added += jdbc.update(sql, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("title", sample.title())
                    .addValue("timeOfDay", sample.timeOfDay()).addValue("routineTime", sample.time())
                    .addValue("completedToday", sample.completedToday()).addValue("today", today));
        }
        return added;
    }

    private int seedIncome(Long userId, LocalDate today) {
        return jdbc.update("""
                INSERT INTO income (user_id, source, amount, income_date, description)
                SELECT :userId, 'Monthly salary', 62500.00, :incomeDate, 'Monthly take-home pay.'
                WHERE NOT EXISTS (
                    SELECT 1 FROM income
                    WHERE user_id = :userId AND source = 'Monthly salary' AND income_date = :incomeDate
                )
                """, new MapSqlParameterSource().addValue("userId", userId).addValue("incomeDate", today));
    }

    private int seedExpenses(Long userId, LocalDate today) {
        List<ExpenseSample> samples = List.of(
                new ExpenseSample("Monthly home rent", "Bills", new BigDecimal("18000.00"), today.minusDays(2), "Monthly rent for the apartment."),
                new ExpenseSample("Groceries for the week", "Food", new BigDecimal("1280.00"), today.minusDays(1), "Market and a few pantry basics."),
                new ExpenseSample("Home internet", "Bills", new BigDecimal("899.00"), today.minusDays(1), "Monthly connection bill."),
                new ExpenseSample("Coffee and lunch", "Food", new BigDecimal("420.00"), today, "A quick lunch between work blocks."),
                new ExpenseSample("Metro and auto rides", "Transportation", new BigDecimal("310.00"), today, "Getting across town today."),
                new ExpenseSample("Train ticket for a weekend visit", "Travel", new BigDecimal("1450.00"), today.minusDays(1), "Booked an intercity train for a visit home.")
        );
        int added = 0;
        String sql = """
                INSERT INTO expenses (user_id, category_id, title, amount, expense_date, notes)
                SELECT :userId, :categoryId, :title, :amount, :expenseDate, :notes
                WHERE NOT EXISTS (
                    SELECT 1 FROM expenses
                    WHERE user_id = :userId AND title = :title AND expense_date = :expenseDate
                )
                """;
        for (ExpenseSample sample : samples) {
            Long categoryId = categoryId(userId, sample.category());
            added += jdbc.update(sql, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("categoryId", categoryId)
                    .addValue("title", sample.title()).addValue("amount", sample.amount())
                    .addValue("expenseDate", sample.date()).addValue("notes", sample.notes()));
        }
        return added;
    }

    private int seedSubscriptions(Long userId, LocalDate today) {
        List<SubscriptionSample> samples = List.of(
                new SubscriptionSample("ChatGPT Plus", "OpenAI", "AI tools", "MONTHLY", new BigDecimal("1999.00"), today.plusDays(4)),
                new SubscriptionSample("Claude Pro", "Anthropic", "AI tools", "MONTHLY", new BigDecimal("1999.00"), today.plusDays(8)),
                new SubscriptionSample("Gemini Advanced", "Google", "AI tools", "MONTHLY", new BigDecimal("1950.00"), today.plusDays(12)),
                new SubscriptionSample("Netflix", "Netflix", "Entertainment", "MONTHLY", new BigDecimal("649.00"), today.plusDays(16)),
                new SubscriptionSample("Prime membership", "Amazon", "Entertainment", "YEARLY", new BigDecimal("1499.00"), today.plusDays(20))
        );
        String sql = """
                INSERT INTO subscriptions (
                    user_id, name, provider, category, billing_cycle, price, start_date,
                    next_payment_date, payment_method, status, notes
                )
                SELECT :userId, :name, :provider, :category, :billingCycle, :price, :startDate,
                       :nextPaymentDate, 'Card', 'ACTIVE', 'Sample plan for the LifeOS preview.'
                WHERE NOT EXISTS (
                    SELECT 1 FROM subscriptions WHERE user_id = :userId AND name = :name AND provider = :provider
                )
                """;
        int added = 0;
        for (SubscriptionSample sample : samples) {
            added += jdbc.update(sql, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("name", sample.name())
                    .addValue("provider", sample.provider()).addValue("category", sample.category())
                    .addValue("billingCycle", sample.billingCycle()).addValue("price", sample.price())
                    .addValue("startDate", today.minusDays(45))
                    .addValue("nextPaymentDate", sample.nextPaymentDate()));
        }
        return added;
    }

    private int seedDiaryEntries(Long userId, LocalDate today) {
        List<DiarySample> samples = List.of(
                new DiarySample("A little more breathing room",
                        "Yesterday felt busy, but a short walk after work helped me reset. I want to leave a little more space between tasks this week.",
                        "Calm", today.minusDays(1)),
                new DiarySample("Small wins count",
                        "I got through the main work tasks and took a proper lunch break. Tomorrow I want to finish the budget check before the afternoon gets away from me.",
                        "Focused", today)
        );
        String sql = """
                INSERT INTO diary_entries (user_id, entry_date, title, content, mood, tags)
                SELECT :userId, :entryDate, :title, :content, :mood, 'daily reflection, sample'
                WHERE NOT EXISTS (
                    SELECT 1 FROM diary_entries
                    WHERE user_id = :userId AND entry_date = :entryDate AND title = :title
                )
                """;
        int added = 0;
        for (DiarySample sample : samples) {
            added += jdbc.update(sql, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("entryDate", sample.date())
                    .addValue("title", sample.title()).addValue("content", sample.content())
                    .addValue("mood", sample.mood()));
        }
        return added;
    }

    private int seedBudgets(Long userId, LocalDate today) {
        int added = 0;
        Map<String, BigDecimal> limits = Map.of(
                "Food", new BigDecimal("15000.00"),
                "Bills", new BigDecimal("25000.00"),
                "Transportation", new BigDecimal("5000.00"),
                "Travel", new BigDecimal("5000.00"));
        for (String category : SAMPLE_CATEGORIES) {
            int inserted = jdbc.update("""
                    INSERT INTO budgets (user_id, category_id, month_year, limit_amount)
                    SELECT :userId, :categoryId, :monthYear, :limitAmount
                    WHERE NOT EXISTS (
                        SELECT 1 FROM budgets
                        WHERE user_id = :userId AND category_id = :categoryId AND month_year = :monthYear
                    )
                    """, new MapSqlParameterSource()
                    .addValue("userId", userId).addValue("categoryId", categoryId(userId, category))
                    .addValue("monthYear", YearMonth.from(today).toString())
                    .addValue("limitAmount", limits.get(category)));
            added += inserted;
        }
        return added;
    }

    private List<Map<String, Object>> budgetRows(Long userId, YearMonth month) {
        LocalDate start = month.atDay(1);
        LocalDate end = month.atEndOfMonth();
        return jdbc.queryForList("""
                SELECT b.id, c.name AS category, b.month_year, b.limit_amount,
                       COALESCE(SUM(e.amount), 0) AS spent
                FROM budgets b
                JOIN expense_categories c ON c.id = b.category_id
                LEFT JOIN expenses e ON e.user_id = b.user_id AND e.category_id = b.category_id
                     AND e.expense_date BETWEEN :start AND :end
                WHERE b.user_id = :userId AND b.month_year = :month
                GROUP BY b.id, c.name, b.month_year, b.limit_amount
                ORDER BY c.name
                """, new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("month", month.toString())
                .addValue("start", start)
                .addValue("end", end));
    }

    private Long categoryId(Long userId, String name) {
        List<Long> matches = jdbc.query("""
                SELECT id FROM expense_categories
                WHERE LOWER(name) = LOWER(:name) AND (is_default = TRUE OR user_id = :userId)
                ORDER BY CASE WHEN user_id = :userId THEN 0 ELSE 1 END, id
                LIMIT 1
                """, new MapSqlParameterSource().addValue("name", name.trim()).addValue("userId", userId),
                (rs, rowNum) -> rs.getLong("id"));
        if (matches.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose one of the available expense categories.");
        }
        return matches.get(0);
    }

    private Map<String, Object> taskById(Long userId, Long id) {
        return jdbc.queryForMap("SELECT id, title, description, task_date, task_time, priority, status, category " +
                "FROM tasks WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId));
    }

    private Map<String, Object> routineById(Long userId, Long id) {
        return jdbc.queryForMap("SELECT id, title, time_of_day, routine_time, is_completed_today " +
                        "FROM routines WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId));
    }

    private Map<String, Object> subscriptionById(Long userId, Long id) {
        return jdbc.queryForMap("SELECT id, name, provider, category, billing_cycle, price, start_date, " +
                        "next_payment_date, payment_method, status, notes FROM subscriptions " +
                        "WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId));
    }

    private Map<String, Object> diaryById(Long userId, Long id) {
        return jdbc.queryForMap("SELECT id, entry_date, title, content, mood, tags FROM diary_entries " +
                        "WHERE id = :id AND user_id = :userId",
                new MapSqlParameterSource().addValue("id", id).addValue("userId", userId));
    }

    private Long userId(String email) {
        User user = authService.findEntityByEmail(email);
        return user.getId();
    }

    private YearMonth parseYearMonth(String value) {
        try {
            return value == null || value.isBlank() ? YearMonth.now() : YearMonth.parse(value);
        } catch (DateTimeParseException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Month must use YYYY-MM format.");
        }
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The start date must be on or before the end date.");
        }
        if (from.plusDays(MAX_CALENDAR_RANGE_DAYS).isBefore(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a date range of 93 days or less.");
        }
    }

    private void requireUpdated(int affectedRows, String label) {
        if (affectedRows == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, label + " not found.");
        }
    }

    private record TaskSample(String title, String description, LocalDate date, LocalTime time,
                              String priority, String status, String category) {
    }

    private record RoutineSample(String title, String timeOfDay, LocalTime time, boolean completedToday) {
    }

    private record ExpenseSample(String title, String category, BigDecimal amount, LocalDate date, String notes) {
    }

    private record SubscriptionSample(String name, String provider, String category, String billingCycle,
                                      BigDecimal price, LocalDate nextPaymentDate) {
    }

    private record DiarySample(String title, String content, String mood, LocalDate date) {
    }
}
