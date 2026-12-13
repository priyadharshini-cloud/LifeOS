package com.lifeos.service;

import com.lifeos.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private NamedParameterJdbcTemplate jdbc;

    @Mock
    private AuthService authService;

    private ReportService reportService;

    @BeforeEach
    void setUp() {
        reportService = new ReportService(jdbc, authService);
        User user = new User();
        user.setId(42L);
        user.setEmail("owner@example.com");
        user.setCurrency("USD");
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
    }

    @Test
    void reportAggregatesUserScopedFinancialTaskAndSubscriptionData() {
        when(jdbc.queryForList(anyString(), any(MapSqlParameterSource.class)))
                .thenReturn(List.of(Map.of("month", "2026-01", "total", new BigDecimal("1000.00"))))
                .thenReturn(List.of(Map.of("month", "2026-01", "total", new BigDecimal("200.00"))))
                .thenReturn(List.of(Map.of("category", "Food", "total", new BigDecimal("200.00"))))
                .thenReturn(List.of(
                        Map.of("status", "COMPLETED", "task_count", 2L),
                        Map.of("status", "PENDING", "task_count", 1L)))
                .thenReturn(List.of(
                        Map.of("billing_cycle", "MONTHLY", "subscription_count", 1L, "total_price", new BigDecimal("50.00")),
                        Map.of("billing_cycle", "YEARLY", "subscription_count", 1L, "total_price", new BigDecimal("1200.00"))));

        var report = reportService.getReport(
                "owner@example.com",
                LocalDate.parse("2026-01-01"),
                LocalDate.parse("2026-02-28"));

        assertEquals(new BigDecimal("1000.00"), report.summary().totalIncome());
        assertEquals(new BigDecimal("200.00"), report.summary().totalExpenses());
        assertEquals(new BigDecimal("800.00"), report.summary().net());
        assertEquals(2, report.monthlyTrend().size());
        assertEquals(BigDecimal.ZERO, report.monthlyTrend().get(1).income());
        assertEquals("Food", report.spendingByCategory().get(0).category());
        assertEquals(67, report.taskStats().completionPercent());
        assertEquals(new BigDecimal("150.00"), report.subscriptionStats().monthlyEquivalent());
        assertEquals(2, report.subscriptionStats().activeCount());

        ArgumentCaptor<String> statements = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<MapSqlParameterSource> parameters = ArgumentCaptor.forClass(MapSqlParameterSource.class);
        verify(jdbc, times(5)).queryForList(statements.capture(), parameters.capture());
        assertTrue(statements.getAllValues().stream().allMatch(sql -> sql.contains("user_id = :userId")));
        assertTrue(parameters.getAllValues().stream().allMatch(params -> params.getValue("userId").equals(42L)));
    }

    @Test
    void reportRejectsInvalidDateRangesBeforeQuerying() {
        assertThrows(ResponseStatusException.class, () -> reportService.getReport(
                "owner@example.com",
                LocalDate.parse("2026-02-01"),
                LocalDate.parse("2026-01-01")));
        assertThrows(ResponseStatusException.class, () -> reportService.getReport(
                "owner@example.com",
                LocalDate.parse("2020-01-01"),
                LocalDate.parse("2025-01-02")));

        verify(jdbc, times(0)).queryForList(anyString(), any(MapSqlParameterSource.class));
    }
}
