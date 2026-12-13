package com.lifeos.service;

import com.lifeos.dto.AuthResponse;
import com.lifeos.dto.AuthSettingsDtos.PasswordChangeRequest;
import com.lifeos.dto.AuthSettingsDtos.ProfileUpdateRequest;
import com.lifeos.dto.LoginRequest;
import com.lifeos.dto.RegisterRequest;
import com.lifeos.dto.UserResponse;
import com.lifeos.entity.User;
import com.lifeos.exception.ConflictException;
import com.lifeos.exception.UnauthorizedException;
import com.lifeos.repository.UserRepository;
import com.lifeos.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Handles user registration (with BCrypt hashing), credential verification,
 * JWT issuance, and resolving the currently authenticated user.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleIdentityService googleIdentityService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            GoogleIdentityService googleIdentityService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.googleIdentityService = googleIdentityService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setCurrency(normalizeCurrency(request.getCurrency()));

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved.getId(), saved.getEmail());

        return new AuthResponse(token, toUserResponse(saved));
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, toUserResponse(user));
    }

    @Transactional
    public AuthResponse loginWithGoogle(String credential) {
        GoogleIdentityService.VerifiedGoogleUser googleUser = googleIdentityService.verify(credential);
        String normalizedEmail = googleUser.email().trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail).orElseGet(() -> {
            User newUser = new User();
            String name = googleUser.name().isBlank()
                    ? normalizedEmail.substring(0, normalizedEmail.indexOf('@'))
                    : googleUser.name();
            newUser.setFullName(name.length() > 100 ? name.substring(0, 100) : name);
            newUser.setEmail(normalizedEmail);
            newUser.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            newUser.setCurrency("INR");
            return userRepository.save(newUser);
        });

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, toUserResponse(user));
    }

    public UserResponse getCurrentUser(String email) {
        User user = findEntityByEmail(email);
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(String email, ProfileUpdateRequest request) {
        User user = findEntityByEmail(email);
        user.setFullName(request.fullName().trim());
        user.setCurrency(normalizeCurrency(request.currency()));
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(String email, PasswordChangeRequest request) {
        User user = findEntityByEmail(email);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Current password is incorrect.");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new ConflictException("The new password must be different from the current password.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public User findEntityByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found."));
    }

    private UserResponse toUserResponse(User user) {
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getCurrency());
    }

    private String normalizeCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            return "INR";
        }
        String upper = currency.trim().toUpperCase();
        return switch (upper) {
            case "INR", "USD", "EUR", "GBP" -> upper;
            default -> "INR";
        };
    }
}
