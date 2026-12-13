package com.lifeos.dto;

public class UserResponse {
    private Long id;
    private String fullName;
    private String email;
    private String currency;

    public UserResponse(Long id, String fullName, String email, String currency) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.currency = currency;
    }

    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getCurrency() { return currency; }
}
