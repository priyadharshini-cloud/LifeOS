package com.lifeos.controller;

import com.lifeos.dto.WorkspaceDtos.BudgetRequest;
import com.lifeos.dto.WorkspaceDtos.DiaryRequest;
import com.lifeos.dto.WorkspaceDtos.ExpenseRequest;
import com.lifeos.dto.WorkspaceDtos.IncomeRequest;
import com.lifeos.dto.WorkspaceDtos.RoutineCompletionRequest;
import com.lifeos.dto.WorkspaceDtos.RoutineRequest;
import com.lifeos.dto.WorkspaceDtos.SubscriptionRequest;
import com.lifeos.dto.WorkspaceDtos.SubscriptionStatusRequest;
import com.lifeos.dto.WorkspaceDtos.TaskRequest;
import com.lifeos.dto.WorkspaceDtos.TaskStatusRequest;
import com.lifeos.service.WorkspaceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    public WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @GetMapping("/api/planner")
    public ResponseEntity<Map<String, Object>> planner(
            Authentication authentication,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return ResponseEntity.ok(workspaceService.getPlanner(authentication.getName(), from, to));
    }

    @PostMapping("/api/planner/tasks")
    public ResponseEntity<Map<String, Object>> createTask(
            Authentication authentication, @Valid @RequestBody TaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createTask(authentication.getName(), request));
    }

    @PatchMapping("/api/planner/tasks/{id}/status")
    public ResponseEntity<Void> updateTaskStatus(
            Authentication authentication, @PathVariable long id,
            @Valid @RequestBody TaskStatusRequest request) {
        workspaceService.updateTaskStatus(authentication.getName(), id, request.status());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/planner/tasks/{id}")
    public ResponseEntity<Void> deleteTask(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteTask(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/planner/routines")
    public ResponseEntity<Map<String, Object>> createRoutine(
            Authentication authentication, @Valid @RequestBody RoutineRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createRoutine(authentication.getName(), request));
    }

    @PatchMapping("/api/planner/routines/{id}/completion")
    public ResponseEntity<Void> updateRoutineCompletion(
            Authentication authentication, @PathVariable long id,
            @Valid @RequestBody RoutineCompletionRequest request) {
        workspaceService.updateRoutineCompletion(authentication.getName(), id, request.completed());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/planner/routines/{id}")
    public ResponseEntity<Void> deleteRoutine(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteRoutine(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/finance/transactions")
    public ResponseEntity<Map<String, Object>> transactions(
            Authentication authentication,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return ResponseEntity.ok(workspaceService.getTransactions(authentication.getName(), from, to));
    }

    @PostMapping("/api/finance/income")
    public ResponseEntity<Map<String, Object>> createIncome(
            Authentication authentication, @Valid @RequestBody IncomeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createIncome(authentication.getName(), request));
    }

    @DeleteMapping("/api/finance/income/{id}")
    public ResponseEntity<Void> deleteIncome(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteIncome(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/finance/expenses")
    public ResponseEntity<Map<String, Object>> createExpense(
            Authentication authentication, @Valid @RequestBody ExpenseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createExpense(authentication.getName(), request));
    }

    @DeleteMapping("/api/finance/expenses/{id}")
    public ResponseEntity<Void> deleteExpense(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteExpense(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/finance/subscriptions")
    public ResponseEntity<Map<String, Object>> subscriptions(Authentication authentication) {
        return ResponseEntity.ok(workspaceService.getSubscriptions(authentication.getName()));
    }

    @PostMapping("/api/finance/subscriptions")
    public ResponseEntity<Map<String, Object>> createSubscription(
            Authentication authentication, @Valid @RequestBody SubscriptionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createSubscription(authentication.getName(), request));
    }

    @PatchMapping("/api/finance/subscriptions/{id}/status")
    public ResponseEntity<Void> updateSubscriptionStatus(
            Authentication authentication, @PathVariable long id,
            @Valid @RequestBody SubscriptionStatusRequest request) {
        workspaceService.updateSubscriptionStatus(authentication.getName(), id, request.status());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/finance/subscriptions/{id}")
    public ResponseEntity<Void> deleteSubscription(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteSubscription(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/finance/budgets")
    public ResponseEntity<Map<String, Object>> budgets(
            Authentication authentication, @RequestParam(required = false) String month) {
        return ResponseEntity.ok(workspaceService.getBudgets(authentication.getName(), month));
    }

    @PutMapping("/api/finance/budgets")
    public ResponseEntity<Map<String, Object>> saveBudget(
            Authentication authentication, @Valid @RequestBody BudgetRequest request) {
        return ResponseEntity.ok(workspaceService.saveBudget(authentication.getName(), request));
    }

    @GetMapping("/api/diary")
    public ResponseEntity<Map<String, Object>> diary(
            Authentication authentication,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(workspaceService.getDiary(authentication.getName(), search));
    }

    @PostMapping("/api/diary")
    public ResponseEntity<Map<String, Object>> createDiaryEntry(
            Authentication authentication, @Valid @RequestBody DiaryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.createDiaryEntry(authentication.getName(), request));
    }

    @DeleteMapping("/api/diary/{id}")
    public ResponseEntity<Void> deleteDiaryEntry(Authentication authentication, @PathVariable long id) {
        workspaceService.deleteDiaryEntry(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/calendar")
    public ResponseEntity<Map<String, Object>> calendar(
            Authentication authentication,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        return ResponseEntity.ok(workspaceService.getCalendar(authentication.getName(), from, to));
    }

    @PostMapping("/api/demo/seed")
    public ResponseEntity<Map<String, Object>> seedDemoData(Authentication authentication) {
        return ResponseEntity.ok(workspaceService.seedDemoData(authentication.getName()));
    }
}
