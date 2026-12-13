package com.lifeos.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardSummaryResponse {

    private long todayTasksCount;
    private long completedTasksCount;
    private long pendingTasksCount;
    private int dailyCompletionPercent;

    private BigDecimal monthlyIncome;
    private BigDecimal monthlyExpenses;
    private BigDecimal monthlySavings;
    private BigDecimal monthlySubscriptions;
    private long activeSubscriptionsCount;

    private List<Map<String, Object>> upcomingTasks;
    private List<Map<String, Object>> upcomingRenewals;
    private Map<String, Object> recentDiaryEntry;
    private List<Map<String, Object>> monthlyTrend;

    public long getTodayTasksCount() { return todayTasksCount; }
    public void setTodayTasksCount(long todayTasksCount) { this.todayTasksCount = todayTasksCount; }

    public long getCompletedTasksCount() { return completedTasksCount; }
    public void setCompletedTasksCount(long completedTasksCount) { this.completedTasksCount = completedTasksCount; }

    public long getPendingTasksCount() { return pendingTasksCount; }
    public void setPendingTasksCount(long pendingTasksCount) { this.pendingTasksCount = pendingTasksCount; }

    public int getDailyCompletionPercent() { return dailyCompletionPercent; }
    public void setDailyCompletionPercent(int dailyCompletionPercent) { this.dailyCompletionPercent = dailyCompletionPercent; }

    public BigDecimal getMonthlyIncome() { return monthlyIncome; }
    public void setMonthlyIncome(BigDecimal monthlyIncome) { this.monthlyIncome = monthlyIncome; }

    public BigDecimal getMonthlyExpenses() { return monthlyExpenses; }
    public void setMonthlyExpenses(BigDecimal monthlyExpenses) { this.monthlyExpenses = monthlyExpenses; }

    public BigDecimal getMonthlySavings() { return monthlySavings; }
    public void setMonthlySavings(BigDecimal monthlySavings) { this.monthlySavings = monthlySavings; }

    public BigDecimal getMonthlySubscriptions() { return monthlySubscriptions; }
    public void setMonthlySubscriptions(BigDecimal monthlySubscriptions) { this.monthlySubscriptions = monthlySubscriptions; }

    public long getActiveSubscriptionsCount() { return activeSubscriptionsCount; }
    public void setActiveSubscriptionsCount(long activeSubscriptionsCount) { this.activeSubscriptionsCount = activeSubscriptionsCount; }

    public List<Map<String, Object>> getUpcomingTasks() { return upcomingTasks; }
    public void setUpcomingTasks(List<Map<String, Object>> upcomingTasks) { this.upcomingTasks = upcomingTasks; }

    public List<Map<String, Object>> getUpcomingRenewals() { return upcomingRenewals; }
    public void setUpcomingRenewals(List<Map<String, Object>> upcomingRenewals) { this.upcomingRenewals = upcomingRenewals; }

    public Map<String, Object> getRecentDiaryEntry() { return recentDiaryEntry; }
    public void setRecentDiaryEntry(Map<String, Object> recentDiaryEntry) { this.recentDiaryEntry = recentDiaryEntry; }

    public List<Map<String, Object>> getMonthlyTrend() { return monthlyTrend; }
    public void setMonthlyTrend(List<Map<String, Object>> monthlyTrend) { this.monthlyTrend = monthlyTrend; }
}
