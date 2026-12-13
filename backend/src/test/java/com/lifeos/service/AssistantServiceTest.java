package com.lifeos.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lifeos.dto.AssistantDtos.ChatTurn;
import com.lifeos.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class AssistantServiceTest {

    private NamedParameterJdbcTemplate jdbc;
    private AuthService authService;
    private MockRestServiceServer ollamaServer;
    private AssistantService assistantService;

    @BeforeEach
    void setUp() {
        jdbc = org.mockito.Mockito.mock(NamedParameterJdbcTemplate.class);
        authService = org.mockito.Mockito.mock(AuthService.class);
        RestClient.Builder builder = RestClient.builder();
        ollamaServer = MockRestServiceServer.bindTo(builder).build();
        assistantService = new AssistantService(
                jdbc, authService, builder, new ObjectMapper(), "http://localhost:11434", "llama3.2:3b");

        User user = new User();
        user.setId(42L);
        user.setEmail("owner@example.com");
        user.setCurrency("INR");
        when(authService.findEntityByEmail("owner@example.com")).thenReturn(user);
        when(jdbc.queryForList(anyString(), any(MapSqlParameterSource.class))).thenReturn(List.of());
    }

    @Test
    void sendsOnlyAuthenticatedUsersScopedContextToLocalOllama() {
        ollamaServer.expect(requestTo("http://localhost:11434/api/chat"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(content().string(containsString("I have three tasks")))
                .andExpect(content().string(containsString("\"keep_alive\":\"30m\"")))
                .andExpect(content().string(containsString("\"num_ctx\":1536")))
                .andExpect(content().string(containsString("\"num_predict\":120")))
                .andRespond(withSuccess(
                        "{\"message\":{\"content\":\"Try focusing on your highest-priority task.\"}}",
                        MediaType.APPLICATION_JSON));

        String reply = assistantService.ask(
                "owner@example.com",
                "What should I focus on?",
                List.of(
                        new ChatTurn("user", "I have three tasks."),
                        new ChatTurn("assistant", "I have three tasks")));

        assertEquals("Try focusing on your highest-priority task.", reply);
        org.mockito.ArgumentCaptor<String> statements =
                org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.ArgumentCaptor<MapSqlParameterSource> parameters =
                org.mockito.ArgumentCaptor.forClass(MapSqlParameterSource.class);
        verify(jdbc, times(7)).queryForList(statements.capture(), parameters.capture());
        assertTrue(statements.getAllValues().stream().allMatch(sql -> sql.contains("user_id = :userId")));
        assertTrue(parameters.getAllValues().stream().allMatch(params -> params.getValue("userId").equals(42L)));
        ollamaServer.verify();
    }
}
