package com.lifeos.controller;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Phase 1 verification endpoint so you can test Spring Boot + PostgreSQL
 * connectivity directly in Postman or the browser.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    @PersistenceContext
    private EntityManager entityManager;

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Object dbCheck = entityManager.createNativeQuery("SELECT 1").getSingleResult();

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "UP");
        body.put("service", "LifeOS Backend");
        body.put("database", dbCheck != null ? "CONNECTED" : "UNKNOWN");
        body.put("assistant", "enabled");
        body.put("timestamp", Instant.now().toString());

        return ResponseEntity.ok(body);
    }
}
