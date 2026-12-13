package com.lifeos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.Valid;

import java.util.List;

public final class AssistantDtos {

    private AssistantDtos() {
    }

    public record ChatRequest(
            @NotBlank(message = "Write a question for the assistant.")
            @Size(max = 2000, message = "Questions must be 2000 characters or fewer.")
            String message,
            @Size(max = 8, message = "Only the last 8 conversation messages can be sent.")
            List<@Valid ChatTurn> history) {
    }

    public record ChatTurn(
            @NotBlank @Pattern(regexp = "user|assistant") String role,
            @NotBlank @Size(max = 2000) String content) {
    }

    public record ChatResponse(String reply) {
    }
}
