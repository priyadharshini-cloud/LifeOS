
package com.lifeos.service;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.test.web.client.MockRestServiceServer;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lifeos.dto.AssistantDtos.ChatTurn;
import com.lifeos.entity.User;

class AssistantServiceTest {

    private NamedParameterJdbcTemplate jdbc;
    private AuthService authService;
    private MockRestServiceServer geminiServer;
    private AssistantService assistantService;

    @BeforeEach
    void setUp() {

        jdbc = org.mockito.Mockito.mock(NamedParameterJdbcTemplate.class);
        authService = org.mockito.Mockito.mock(AuthService.class);

        RestClient.Builder builder = RestClient.builder();

        geminiServer = MockRestServiceServer.bindTo(builder).build();

        assistantService = new AssistantService(
                jdbc,
                authService,
                builder,
                new ObjectMapper(),
                "https://generativelanguage.googleapis.com/v1beta",
                "test-api-key",
                "gemini-2.5-flash"
        );

        User user = new User();
        user.setId(42L);
        user.setEmail("owner@example.com");
        user.setCurrency("INR");

        when(authService.findEntityByEmail("owner@example.com"))
                .thenReturn(user);

        when(jdbc.queryForList(
                anyString(),
                any(MapSqlParameterSource.class)))
                .thenReturn(List.of());
    }

    @Test
    void sendsOnlyAuthenticatedUsersScopedContextToGemini() {

        geminiServer.expect(requestTo(
                        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-api-key"))
                .andExpect(content().string(containsString("I have three tasks")))
                .andExpect(content().string(containsString("systemInstruction")))
                .andExpect(content().string(containsString("generationConfig")))
                .andRespond(withSuccess(
                        """
                        {
                          "candidates": [
                            {
                              "content": {
                                "parts": [
                                  {
                                    "text": "Try focusing on your highest-priority task."
                                  }
                                ]
                              }
                            }
                          ]
                        }
                        """,
                        MediaType.APPLICATION_JSON
                ));

        String reply = assistantService.ask(
                "owner@example.com",
                "What should I focus on?",
                List.of(
                        new ChatTurn("user", "I have three tasks."),
                        new ChatTurn("assistant", "I have three tasks.")
                )
        );

        assertEquals(
                "Try focusing on your highest-priority task.",
                reply
        );

        org.mockito.ArgumentCaptor<String> statements =
                org.mockito.ArgumentCaptor.forClass(String.class);

        org.mockito.ArgumentCaptor<MapSqlParameterSource> parameters =
                org.mockito.ArgumentCaptor.forClass(MapSqlParameterSource.class);

        verify(jdbc, times(7))
                .queryForList(statements.capture(), parameters.capture());

        assertTrue(
                statements.getAllValues().stream()
                        .allMatch(sql -> sql.contains("user_id = :userId"))
        );

        assertTrue(
                parameters.getAllValues().stream()
                        .allMatch(params ->
                                params.getValue("userId").equals(42L))
        );

        geminiServer.verify();
    }
}
