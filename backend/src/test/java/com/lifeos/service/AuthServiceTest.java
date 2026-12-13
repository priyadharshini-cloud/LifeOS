package com.lifeos.service;

import com.lifeos.dto.AuthResponse;
import com.lifeos.dto.AuthSettingsDtos.PasswordChangeRequest;
import com.lifeos.dto.AuthSettingsDtos.ProfileUpdateRequest;
import com.lifeos.entity.User;
import com.lifeos.exception.UnauthorizedException;
import com.lifeos.repository.UserRepository;
import com.lifeos.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private GoogleIdentityService googleIdentityService;

    @Test
    void googleLoginCreatesAccountAndIssuesLifeOsToken() {
        when(googleIdentityService.verify("credential"))
                .thenReturn(new GoogleIdentityService.VerifiedGoogleUser("New.User@example.com", "New User"));
        when(userRepository.findByEmail("new.user@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(any(String.class))).thenReturn("unusable-random-password-hash");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(12L);
            return saved;
        });
        when(jwtService.generateToken(12L, "new.user@example.com")).thenReturn("lifeos-jwt");

        AuthService service = new AuthService(userRepository, passwordEncoder, jwtService, googleIdentityService);
        AuthResponse response = service.loginWithGoogle("credential");

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("new.user@example.com", userCaptor.getValue().getEmail());
        assertEquals("New User", userCaptor.getValue().getFullName());
        assertEquals("INR", userCaptor.getValue().getCurrency());
        assertEquals("lifeos-jwt", response.getToken());
        assertEquals("new.user@example.com", response.getUser().getEmail());
    }

    @Test
    void googleLoginUsesExistingAccountForSameVerifiedEmail() {
        User existing = new User();
        existing.setId(34L);
        existing.setFullName("Existing User");
        existing.setEmail("owner@example.com");
        existing.setCurrency("USD");
        when(googleIdentityService.verify("credential"))
                .thenReturn(new GoogleIdentityService.VerifiedGoogleUser("owner@example.com", "Google Name"));
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(existing));
        when(jwtService.generateToken(34L, "owner@example.com")).thenReturn("lifeos-jwt");

        AuthService service = new AuthService(userRepository, passwordEncoder, jwtService, googleIdentityService);
        AuthResponse response = service.loginWithGoogle("credential");

        assertEquals("lifeos-jwt", response.getToken());
        assertEquals("Existing User", response.getUser().getFullName());
        assertEquals("USD", response.getUser().getCurrency());
    }

    @Test
    void updateProfileSavesTrimmedNameAndNormalizedCurrency() {
        User user = new User();
        user.setId(42L);
        user.setFullName("Old Name");
        user.setEmail("owner@example.com");
        user.setCurrency("INR");
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        AuthService service = new AuthService(userRepository, passwordEncoder, jwtService, googleIdentityService);
        var response = service.updateProfile(
                "owner@example.com", new ProfileUpdateRequest("  New Name  ", "usd"));

        assertEquals("New Name", response.getFullName());
        assertEquals("USD", response.getCurrency());
        verify(userRepository).save(user);
    }

    @Test
    void changePasswordVerifiesAndReplacesThePasswordHash() {
        User user = new User();
        user.setEmail("owner@example.com");
        user.setPasswordHash("old-hash");
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("current-password", "old-hash")).thenReturn(true);
        when(passwordEncoder.matches("new-password", "old-hash")).thenReturn(false);
        when(passwordEncoder.encode("new-password")).thenReturn("new-hash");
        when(userRepository.save(user)).thenReturn(user);

        AuthService service = new AuthService(userRepository, passwordEncoder, jwtService, googleIdentityService);
        service.changePassword(
                "owner@example.com",
                new PasswordChangeRequest("current-password", "new-password"));

        assertEquals("new-hash", user.getPasswordHash());
        verify(passwordEncoder).matches(eq("current-password"), eq("old-hash"));
        verify(userRepository).save(user);
    }

    @Test
    void changePasswordRejectsAnIncorrectCurrentPassword() {
        User user = new User();
        user.setEmail("owner@example.com");
        user.setPasswordHash("old-hash");
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "old-hash")).thenReturn(false);

        AuthService service = new AuthService(userRepository, passwordEncoder, jwtService, googleIdentityService);
        assertThrows(UnauthorizedException.class, () -> service.changePassword(
                "owner@example.com",
                new PasswordChangeRequest("wrong-password", "new-password")));
    }
}
