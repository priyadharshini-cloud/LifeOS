package com.lifeos.service;

import com.lifeos.dto.ReportResponse;
import com.lifeos.entity.User;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM");

    private final NamedParameterJdbcTemplate jdbc;
    private final AuthService authService;

    public ReportService(NamedParameterJdbcTemplate jdbc, AuthService authService) {
        this.jdbc = jdbc;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public ReportResponse getReport(String email, LocalDate from, LocalDate to) {
        User user = authService.findEntityByEmail(email);
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? YearMonth.from(end).minusMonths(5).atDay(1) : from;
        validateRange(start, end);

        MapSqlParameterSource parameters = new MapSqlParameterSource()
                .addValue("userId", user.getId())
                .addValue("from", start)
                .addValue("to", end);

        Map<String, BigDecimal> incomeByMonth = monthlyTotals("""
                SELECT TO_CHAR(DATE_TRUNC('month', income_date), 'YYYY-MM') AS month, SUM(amount) AS total
                FROM income
                WHERE user_id = :userId AND income_date BETWEEN :from AND :to
                GROUP BY month
                ORDER BY month
                """, parameters);
        Map<String, BigDecimal> expensesByMonth = monthlyTotals("""
                SELECT TO_CHAR(DATE_TRUNC('month', expense_date), 'YYYY-MM') AS month, SUM(amount) AS total
                FROM expenses
                WHERE user_id = :userId AND expense_date BETWEEN :from AND :to
                GROUP BY month
                ORDER BY month
                """, parameters);

        BigDecimal totalIncome = sum(incomeByMonth);
        BigDecimal totalExpenses = sum(expensesByMonth);
        List<ReportResponse.MonthlyPoint> monthlyTrend = buildMonthlyTrend(start, end, incomeByMonth, expensesByMonth);
        List<ReportResponse.CategoryBreakdown> spendingByCategory = jdbc.queryForList("""
                SELECT c.name AS category, SUM(e.amount) AS total
                FROM expenses e
                JOIN expense_categories c ON c.id = e.category_id
                WHERE e.user_id = :userId AND e.expense_date BETWEEN :from AND :to
                GROUP BY c.name
                ORDER BY total DESC, c.name
                """, parameters).stream()
                .map(row -> new ReportResponse.CategoryBreakdown(
                        String.valueOf(row.get("category")),
                        toBigDecimal(row.get("total"))))
                .toList();

        ReportResponse.TaskStats taskStats = taskStats(jdbc.queryForList("""
                SELECT status, COUNT(*) AS task_count
                FROM tasks
                WHERE user_id = :userId AND task_date BETWEEN :from AND :to
                GROUP BY status
                """, parameters));

        ReportResponse.SubscriptionStats subscriptionStats = subscriptionStats(jdbc.queryForList("""
                SELECT billing_cycle, COUNT(*) AS subscription_count, SUM(price) AS total_price
                FROM subscriptions
                WHERE user_id = :userId AND status = 'ACTIVE'
                GROUP BY billing_cycle
                ORDER BY billing_cycle
                """, parameters));

        return new ReportResponse(
                start,
                end,
                user.getCurrency(),
                new ReportResponse.Summary(totalIncome, totalExpenses, totalIncome.subtract(totalExpenses)),
                monthlyTrend,
                spendingByCategory,
                taskStats,
                subscriptionStats);
    }

    private Map<String, BigDecimal> monthlyTotals(String sql, MapSqlParameterSource parameters) {
        Map<String, BigDecimal> totals = new LinkedHashMap<>();
        for (Map<String, Object> row : jdbc.queryForList(sql, parameters)) {
            totals.put(String.valueOf(row.get("month")), toBigDecimal(row.get("total")));
        }
        return totals;
    }

    private List<ReportResponse.MonthlyPoint> buildMonthlyTrend(
            LocalDate from,
            LocalDate to,
            Map<String, BigDecimal> incomeByMonth,
            Map<String, BigDecimal> expensesByMonth) {
        List<ReportResponse.MonthlyPoint> trend = new ArrayList<>();
        YearMonth month = YearMonth.from(from);
        YearMonth lastMonth = YearMonth.from(to);
        while (!month.isAfter(lastMonth)) {
            String key = month.format(MONTH_FORMAT);
            trend.add(new ReportResponse.MonthlyPoint(
                    key,
                    incomeByMonth.getOrDefault(key, BigDecimal.ZERO),
                    expensesByMonth.getOrDefault(key, BigDecimal.ZERO)));
            month = month.plusMonths(1);
        }
        return trend;
    }

    private ReportResponse.TaskStats taskStats(List<Map<String, Object>> rows) {
        long total = 0;
        long completed = 0;
        long inProgress = 0;
        long pending = 0;
        for (Map<String, Object> row : rows) {
            long count = toLong(row.get("task_count"));
            total += count;
            switch (String.valueOf(row.get("status"))) {
                case "COMPLETED" -> completed += count;
                case "IN_PROGRESS" -> inProgress += count;
                case "PENDING" -> pending += count;
                default -> {
                }
            }
        }
        int completionPercent = total == 0 ? 0 : (int) Math.round(completed * 100.0 / total);
        return new ReportResponse.TaskStats(total, completed, inProgress, pending, completionPercent);
    }

    private ReportResponse.SubscriptionStats subscriptionStats(List<Map<String, Object>> rows) {
        long activeCount = 0;
        BigDecimal monthlyEquivalent = BigDecimal.ZERO;
        List<ReportResponse.SubscriptionCycleBreakdown> byCycle = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            String cycle = String.valueOf(row.get("billing_cycle"));
            long count = toLong(row.get("subscription_count"));
            BigDecimal totalPrice = toBigDecimal(row.get("total_price"));
            BigDecimal monthlyCycleTotal = "YEARLY".equals(cycle)
                    ? totalPrice.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP)
                    : totalPrice;
            activeCount += count;
            monthlyEquivalent = monthlyEquivalent.add(monthlyCycleTotal);
            byCycle.add(new ReportResponse.SubscriptionCycleBreakdown(
                    cycle, count, totalPrice, monthlyCycleTotal));
        }
        return new ReportResponse.SubscriptionStats(
                activeCount,
                monthlyEquivalent,
                monthlyEquivalent.multiply(BigDecimal.valueOf(12)),
                byCycle);
    }

    private BigDecimal sum(Map<String, BigDecimal> amounts) {
        return amounts.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        return value instanceof BigDecimal amount ? amount : new BigDecimal(value.toString());
    }

    private long toLong(Object value) {
        return value == null ? 0 : ((Number) value).longValue();
    }

    private void validateRange(LocalDate from, LocalDate to) {
        if (from.isAfter(to)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "The start date must be on or before the end date.");
        }
        Period range = Period.between(from, to);
        if (range.getYears() > 5
                || (range.getYears() == 5 && (range.getMonths() > 0 || range.getDays() > 0))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a report date range of 5 years or less.");
        }
    }
}
