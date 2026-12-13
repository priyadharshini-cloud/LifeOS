package com.lifeos.service;

import com.lifeos.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkspaceServiceTest {

    @Mock
    private NamedParameterJdbcTemplate jdbc;

    @Mock
    private AuthService authService;

    private WorkspaceService workspaceService;

    @BeforeEach
    void setUp() {
        workspaceService = new WorkspaceService(jdbc, authService);
        User user = new User();
        user.setId(42L);
        user.setEmail("owner@example.com");
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
    }

    @Test
    void plannerQueriesAreScopedToAuthenticatedUser() {
        when(jdbc.queryForList(anyString(), any(MapSqlParameterSource.class))).thenReturn(List.of());

        workspaceService.getPlanner("owner@example.com", null, null);

        ArgumentCaptor<MapSqlParameterSource> parameters = ArgumentCaptor.forClass(MapSqlParameterSource.class);
        ArgumentCaptor<String> statements = ArgumentCaptor.forClass(String.class);
        verify(jdbc, times(2)).queryForList(statements.capture(), parameters.capture());
        assertTrue(statements.getAllValues().stream().allMatch(sql -> sql.contains("user_id = :userId")));
        assertEquals(42L, parameters.getAllValues().get(0).getValue("userId"));
        assertEquals(42L, parameters.getAllValues().get(1).getValue("userId"));
    }

    @Test
    void taskStatusUpdateCannotTargetAnotherUsersRecord() {
        when(jdbc.update(anyString(), any(MapSqlParameterSource.class))).thenReturn(1);

        workspaceService.updateTaskStatus("owner@example.com", 73L, "COMPLETED");

        ArgumentCaptor<MapSqlParameterSource> parameters = ArgumentCaptor.forClass(MapSqlParameterSource.class);
        ArgumentCaptor<String> statement = ArgumentCaptor.forClass(String.class);
        verify(jdbc).update(statement.capture(), parameters.capture());
        assertTrue(statement.getValue().contains("WHERE id = :id AND user_id = :userId"));
        assertEquals(42L, parameters.getValue().getValue("userId"));
        assertEquals(73L, parameters.getValue().getValue("id"));
    }

    @Test
    void demoSeedAddsRentAndTravelToPreviouslySeededAccountsWithoutDuplicates() {
        lenient().when(jdbc.queryForObject(contains("EXISTS"), any(MapSqlParameterSource.class), eq(Boolean.class)))
                .thenReturn(true);
        when(jdbc.query(anyString(), any(MapSqlParameterSource.class), ArgumentMatchers.<RowMapper<Long>>any()))
                .thenReturn(List.of(77L));
        when(jdbc.update(anyString(), any(MapSqlParameterSource.class))).thenReturn(1);

        var result = workspaceService.seedDemoData("owner@example.com");

        ArgumentCaptor<String> statements = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<MapSqlParameterSource> parameters = ArgumentCaptor.forClass(MapSqlParameterSource.class);
        verify(jdbc, atLeastOnce()).update(statements.capture(), parameters.capture());
        assertEquals(6, result.get("expensesAdded"));
        assertExpenseSampleIsGuarded(statements.getAllValues(), parameters.getAllValues(),
                "Monthly home rent", new BigDecimal("18000.00"));
        assertExpenseSampleIsGuarded(statements.getAllValues(), parameters.getAllValues(),
                "Train ticket for a weekend visit", new BigDecimal("1450.00"));
    }

    private void assertExpenseSampleIsGuarded(
            List<String> statements,
            List<MapSqlParameterSource> parameters,
            String title,
            BigDecimal amount) {
        for (int index = 0; index < parameters.size(); index++) {
            MapSqlParameterSource sample = parameters.get(index);
            if (sample.hasValue("title") && title.equals(sample.getValue("title"))) {
                assertEquals(amount, sample.getValue("amount"));
                assertTrue(statements.get(index).contains("WHERE NOT EXISTS"));
                return;
            }
        }
        throw new AssertionError("Expected sample expense was not seeded: " + title);
    }
}
