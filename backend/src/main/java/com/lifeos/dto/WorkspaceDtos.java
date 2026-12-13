package com.lifeos.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public final class WorkspaceDtos {

    private WorkspaceDtos() {
    }

    public record TaskRequest(
            @NotBlank @Size(max = 150) String title,
            @Size(max = 2000) String description,
            @NotNull LocalDate taskDate,
            LocalTime taskTime,
            @NotBlank @Pattern(regexp = "LOW|MEDIUM|HIGH") String priority,
            @Size(max = 60) String category) {
    }

    public record TaskStatusRequest(
            @NotBlank @Pattern(regexp = "PENDING|IN_PROGRESS|COMPLETED") String status) {
    }

    public record RoutineRequest(
            @NotBlank @Size(max = 150) String title,
            @NotBlank @Pattern(regexp = "MORNING|AFTERNOON|EVENING") String timeOfDay,
            LocalTime routineTime) {
    }

    public record RoutineCompletionRequest(@NotNull Boolean completed) {
    }

    public record IncomeRequest(
            @NotBlank @Size(max = 120) String source,
            @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
            @NotNull LocalDate incomeDate,
            @Size(max = 2000) String description) {
    }

    public record ExpenseRequest(
            @NotBlank @Size(max = 150) String title,
            @NotBlank @Size(max = 60) String category,
            @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
            @NotNull LocalDate expenseDate,
            @Size(max = 2000) String notes) {
    }

    public record SubscriptionRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 120) String provider,
            @NotBlank @Size(max = 60) String category,
            @NotBlank @Pattern(regexp = "MONTHLY|YEARLY") String billingCycle,
            @NotNull @DecimalMin(value = "0.01") BigDecimal price,
            @NotNull LocalDate startDate,
            @NotNull LocalDate nextPaymentDate,
            @Size(max = 80) String paymentMethod,
            @Size(max = 2000) String notes) {
    }

    public record SubscriptionStatusRequest(
            @NotBlank @Pattern(regexp = "ACTIVE|PAUSED|CANCELLED") String status) {
    }

    public record BudgetRequest(
            @NotBlank @Size(max = 60) String category,
            @NotBlank @Pattern(regexp = "\\d{4}-\\d{2}") String monthYear,
            @NotNull @DecimalMin(value = "0.01") BigDecimal limitAmount) {
    }

    public record DiaryRequest(
            @NotNull LocalDate entryDate,
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 10000) String content,
            @Size(max = 40) String mood,
            @Size(max = 255) String tags) {
    }
}
