package com.lifeos.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ReportResponse(
        LocalDate from,
        LocalDate to,
        String currency,
        Summary summary,
        List<MonthlyPoint> monthlyTrend,
        List<CategoryBreakdown> spendingByCategory,
        TaskStats taskStats,
        SubscriptionStats subscriptionStats) {

    public record Summary(BigDecimal totalIncome, BigDecimal totalExpenses, BigDecimal net) {
    }

    public record MonthlyPoint(String month, BigDecimal income, BigDecimal expenses) {
    }

    public record CategoryBreakdown(String category, BigDecimal total) {
    }

    public record TaskStats(long total, long completed, long inProgress, long pending, int completionPercent) {
    }

    public record SubscriptionStats(
            long activeCount,
            BigDecimal monthlyEquivalent,
            BigDecimal annualizedCost,
            List<SubscriptionCycleBreakdown> byCycle) {
    }

    public record SubscriptionCycleBreakdown(String cycle, long count, BigDecimal totalPrice, BigDecimal monthlyEquivalent) {
    }
}
