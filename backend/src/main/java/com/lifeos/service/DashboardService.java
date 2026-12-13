package com.lifeos.service;

import com.lifeos.dto.DashboardSummaryResponse;
import com.lifeos.entity.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

/**
 * Aggregates live user-scoped dashboard metrics directly from PostgreSQL.
 * Every query filters strictly by the authenticated user's ID.
 */
@Service
public class DashboardService {

    @PersistenceContext
    private EntityManager em;

    private final AuthService authService;

    public DashboardService(AuthService authService) {
        this.authService = authService;
    }

    @SuppressWarnings("unchecked")
    public DashboardSummaryResponse getSummaryForUser(String email) {
        User user = authService.findEntityByEmail(email);
        Long userId = user.getId();

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate monthEnd = today.withDayOfMonth(today.lengthOfMonth());

        // 1. Today's Tasks counts
        long todayTasks = ((Number) em.createNativeQuery(
                "SELECT COUNT(*) FROM tasks WHERE user_id = :uid AND task_date = :today")
                .setParameter("uid", userId)
                .setParameter("today", today)
                .getSingleResult()).longValue();

        long completedToday = ((Number) em.createNativeQuery(
                "SELECT COUNT(*) FROM tasks WHERE user_id = :uid AND task_date = :today AND status = 'COMPLETED'")
                .setParameter("uid", userId)
                .setParameter("today", today)
                .getSingleResult()).longValue();

        long pendingTotal = ((Number) em.createNativeQuery(
                "SELECT COUNT(*) FROM tasks WHERE user_id = :uid AND status <> 'COMPLETED'")
                .setParameter("uid", userId)
                .getSingleResult()).longValue();

        int progressPct = todayTasks == 0 ? 0 : (int) Math.round((completedToday * 100.0) / todayTasks);

        // 2. Monthly Income & Expenses (BigDecimal for exact currency math)
        BigDecimal monthlyIncome = toBigDecimal(em.createNativeQuery(
                "SELECT COALESCE(SUM(amount), 0) FROM income WHERE user_id = :uid AND income_date BETWEEN :start AND :end")
                .setParameter("uid", userId)
                .setParameter("start", monthStart)
                .setParameter("end", monthEnd)
                .getSingleResult());

        BigDecimal monthlyExpenses = toBigDecimal(em.createNativeQuery(
                "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE user_id = :uid AND expense_date BETWEEN :start AND :end")
                .setParameter("uid", userId)
                .setParameter("start", monthStart)
                .setParameter("end", monthEnd)
                .getSingleResult());

        BigDecimal monthlySavings = monthlyIncome.subtract(monthlyExpenses);

        // 3. Active Subscriptions Monthly Equivalent (yearly price / 12)
        List<Object[]> activeSubs = em.createNativeQuery(
                "SELECT billing_cycle, price FROM subscriptions WHERE user_id = :uid AND status = 'ACTIVE'")
                .setParameter("uid", userId)
                .getResultList();

        BigDecimal monthlySubsTotal = BigDecimal.ZERO;
        for (Object[] row : activeSubs) {
            String cycle = String.valueOf(row[0]);
            BigDecimal price = toBigDecimal(row[1]);
            if ("YEARLY".equalsIgnoreCase(cycle)) {
                monthlySubsTotal = monthlySubsTotal.add(price.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP));
            } else {
                monthlySubsTotal = monthlySubsTotal.add(price);
            }
        }

        // 4. Upcoming Tasks (up to 5)
        List<Object[]> taskRows = em.createNativeQuery(
                "SELECT id, title, category, priority, status, task_date FROM tasks " +
                "WHERE user_id = :uid AND status <> 'COMPLETED' ORDER BY task_date ASC, id DESC LIMIT 5")
                .setParameter("uid", userId)
                .getResultList();

        List<Map<String, Object>> upcomingTasks = new ArrayList<>();
        for (Object[] r : taskRows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r[0]);
            m.put("title", r[1]);
            m.put("category", r[2]);
            m.put("priority", r[3]);
            m.put("status", r[4]);
            m.put("taskDate", String.valueOf(r[5]));
            upcomingTasks.add(m);
        }

        // 5. Upcoming Subscription Renewals (up to 4)
        List<Object[]> renewalRows = em.createNativeQuery(
                "SELECT id, name, provider, billing_cycle, price, next_payment_date, status FROM subscriptions " +
                "WHERE user_id = :uid AND status = 'ACTIVE' ORDER BY next_payment_date ASC LIMIT 4")
                .setParameter("uid", userId)
                .getResultList();

        List<Map<String, Object>> upcomingRenewals = new ArrayList<>();
        for (Object[] r : renewalRows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r[0]);
            m.put("name", r[1]);
            m.put("provider", r[2]);
            m.put("billingCycle", r[3]);
            m.put("price", toBigDecimal(r[4]));
            m.put("nextPaymentDate", String.valueOf(r[5]));
            m.put("status", r[6]);
            upcomingRenewals.add(m);
        }

        // 6. Most Recent Diary Entry
        List<Object[]> diaryRows = em.createNativeQuery(
                "SELECT id, title, content, mood, entry_date FROM diary_entries " +
                "WHERE user_id = :uid ORDER BY entry_date DESC, id DESC LIMIT 1")
                .setParameter("uid", userId)
                .getResultList();

        Map<String, Object> recentDiary = null;
        if (!diaryRows.isEmpty()) {
            Object[] d = diaryRows.get(0);
            recentDiary = new LinkedHashMap<>();
            recentDiary.put("id", d[0]);
            recentDiary.put("title", d[1]);
            recentDiary.put("content", d[2]);
            recentDiary.put("mood", d[3]);
            recentDiary.put("entryDate", String.valueOf(d[4]));
        }

        // 7. Last 6 Months Income vs Expense Trend (real PostgreSQL aggregates)
        List<Map<String, Object>> trend = new ArrayList<>();
        YearMonth currentYm = YearMonth.from(today);
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentYm.minusMonths(i);
            LocalDate start = ym.atDay(1);
            LocalDate end = ym.atEndOfMonth();

            BigDecimal inc = toBigDecimal(em.createNativeQuery(
                    "SELECT COALESCE(SUM(amount), 0) FROM income WHERE user_id = :uid AND income_date BETWEEN :s AND :e")
                    .setParameter("uid", userId).setParameter("s", start).setParameter("e", end).getSingleResult());
            BigDecimal exp = toBigDecimal(em.createNativeQuery(
                    "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE user_id = :uid AND expense_date BETWEEN :s AND :e")
                    .setParameter("uid", userId).setParameter("s", start).setParameter("e", end).getSingleResult());

            Map<String, Object> point = new LinkedHashMap<>();
            point.put("month", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            point.put("income", inc);
            point.put("expense", exp);
            point.put("savings", inc.subtract(exp));
            trend.add(point);
        }

        DashboardSummaryResponse res = new DashboardSummaryResponse();
        res.setTodayTasksCount(todayTasks);
        res.setCompletedTasksCount(completedToday);
        res.setPendingTasksCount(pendingTotal);
        res.setDailyCompletionPercent(progressPct);
        res.setMonthlyIncome(monthlyIncome);
        res.setMonthlyExpenses(monthlyExpenses);
        res.setMonthlySavings(monthlySavings);
        res.setMonthlySubscriptions(monthlySubsTotal);
        res.setActiveSubscriptionsCount(activeSubs.size());
        res.setUpcomingTasks(upcomingTasks);
        res.setUpcomingRenewals(upcomingRenewals);
        res.setRecentDiaryEntry(recentDiary);
        res.setMonthlyTrend(trend);

        return res;
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        return new BigDecimal(val.toString());
    }
}
