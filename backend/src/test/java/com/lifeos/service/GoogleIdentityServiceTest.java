package com.lifeos.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.lifeos.config.GoogleAuthConfig;
import com.lifeos.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GoogleIdentityServiceTest {

    @Test
    void applicationConfigurationFallsBackToViteClientIdWhenBackendIdIsUnset() {
        new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withUserConfiguration(GoogleAuthConfig.class, GoogleClientIdProbe.class)
                .withPropertyValues("VITE_GOOGLE_CLIENT_ID=frontend-client-id")
                .run(context -> {
                    assertEquals(
                            "frontend-client-id",
                            context.getBean("resolvedGoogleClientId", String.class));
                });
    }

    @Test
    void applicationConfigurationPrefersBackendGoogleClientId() {
        new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withUserConfiguration(GoogleAuthConfig.class, GoogleClientIdProbe.class)
                .withPropertyValues(
                        "GOOGLE_CLIENT_ID=backend-client-id",
                        "VITE_GOOGLE_CLIENT_ID=frontend-client-id")
                .run(context -> {
                    assertEquals(
                            "backend-client-id",
                            context.getBean("resolvedGoogleClientId", String.class));
                });
    }

    @Test
    void verifyReturnsIdentityOnlyForVerifiedGoogleEmail() throws Exception {
        GoogleIdTokenVerifier verifier = mock(GoogleIdTokenVerifier.class);
        GoogleIdToken idToken = mock(GoogleIdToken.class);
        GoogleIdToken.Payload payload = mock(GoogleIdToken.Payload.class);
        when(verifier.verify("signed-credential")).thenReturn(idToken);
        when(idToken.getPayload()).thenReturn(payload);
        when(payload.getEmailVerified()).thenReturn(true);
        when(payload.getEmail()).thenReturn("person@example.com");
        when(payload.get("name")).thenReturn("Person Example");

        GoogleIdentityService service = new GoogleIdentityService(verifier, "client-id");
        GoogleIdentityService.VerifiedGoogleUser user = service.verify("signed-credential");

        assertEquals("person@example.com", user.email());
        assertEquals("Person Example", user.name());
    }

    @Test
    void verifyRejectsUnverifiedGoogleEmail() throws Exception {
        GoogleIdTokenVerifier verifier = mock(GoogleIdTokenVerifier.class);
        GoogleIdToken idToken = mock(GoogleIdToken.class);
        GoogleIdToken.Payload payload = mock(GoogleIdToken.Payload.class);
        when(verifier.verify("signed-credential")).thenReturn(idToken);
        when(idToken.getPayload()).thenReturn(payload);
        when(payload.getEmailVerified()).thenReturn(false);

        GoogleIdentityService service = new GoogleIdentityService(verifier, "client-id");

        UnauthorizedException exception = assertThrows(
                UnauthorizedException.class,
                () -> service.verify("signed-credential"));
        assertEquals("Google sign-in was not valid. Please try again.", exception.getMessage());
    }

    @Configuration(proxyBeanMethods = false)
    static class GoogleClientIdProbe {
        @Bean
        String resolvedGoogleClientId(@Value("${app.google.client-id:}") String clientId) {
            return clientId;
        }
    }
}
