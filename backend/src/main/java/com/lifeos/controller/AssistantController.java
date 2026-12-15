package com.lifeos.controller;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.lifeos.dto.AssistantDtos.ChatRequest;
import com.lifeos.dto.AssistantDtos.ChatResponse;
import com.lifeos.service.AssistantService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping("/chat")
    public ChatResponse chat(
            Authentication authentication,
            @Valid @RequestBody ChatRequest request) {
        return new ChatResponse(
                assistantService.ask(authentication.getName(), request.message(), request.history()));
    }

    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chatStream(
            Authentication authentication,
            @Valid @RequestBody ChatRequest request) {
        SseEmitter emitter = new SseEmitter(120_000L);
        String email = authentication.getName();
        CompletableFuture.runAsync(() -> {
            try {
                assistantService.askStream(email, request.message(), request.history(), token -> {
                    try {
                        emitter.send(SseEmitter.event().name("token").data(Map.of("token", token)));
                    } catch (IOException ex) {
                        throw new RuntimeException(ex);
                    }
                });
                emitter.send(SseEmitter.event().name("done").data(Map.of("done", true)));
                emitter.complete();
            } catch (ResponseStatusException ex) {
                sendStreamError(emitter, ex.getReason() != null ? ex.getReason() : "Assistant request failed.");
            } catch (Exception ex) {
                sendStreamError(emitter, "The AI assistant could not complete your response. Please try again.");
            }
        });
        return emitter;
    }

    private void sendStreamError(SseEmitter emitter, String message) {
        try {
            emitter.send(SseEmitter.event().name("error").data(Map.of("message", message)));
        } catch (IOException ignored) {
        } finally {
            emitter.complete();
        }
    }
}
