package com.lifeos.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.lifeos.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.security.GeneralSecurityException;

@Service
public class GoogleIdentityService {

    private final GoogleIdTokenVerifier verifier;
    private final String clientId;

    public GoogleIdentityService(
            GoogleIdTokenVerifier verifier,
            @Value("${app.google.client-id:}") String clientId) {
        this.verifier = verifier;
        this.clientId = clientId;
    }

    public VerifiedGoogleUser verify(String credential) {
        if (clientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google sign-in is not configured. Set GOOGLE_CLIENT_ID on the backend or VITE_GOOGLE_CLIENT_ID for local development.");
        }

        final GoogleIdToken idToken;
        try {
            idToken = verifier.verify(credential);
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google sign-in could not be verified right now. Please try again.",
                    e);
        } catch (GeneralSecurityException e) {
            throw new UnauthorizedException("Unable to verify Google sign-in.");
        }

        if (idToken == null || !Boolean.TRUE.equals(idToken.getPayload().getEmailVerified())) {
            throw new UnauthorizedException("Google sign-in was not valid. Please try again.");
        }

        String email = idToken.getPayload().getEmail();
        Object nameClaim = idToken.getPayload().get("name");
        String name = nameClaim instanceof String ? ((String) nameClaim).trim() : "";
        if (email == null || email.isBlank()) {
            throw new UnauthorizedException("Google did not provide a verified email address.");
        }

        return new VerifiedGoogleUser(email, name);
    }

    public record VerifiedGoogleUser(String email, String name) {}
}
