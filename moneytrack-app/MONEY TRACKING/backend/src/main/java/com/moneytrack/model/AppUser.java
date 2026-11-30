package com.moneytrack.model;

import jakarta.persistence.*;

/**
 * A login account. The real password is NEVER stored — only a salted SHA-256 hash.
 * Column names are prefixed to avoid H2 2.x reserved words.
 */
@Entity
@Table(name = "app_users")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_name", nullable = false, unique = true, length = 50)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "salt_value", nullable = false, length = 50)
    private String salt;

    @Column(name = "role_name", nullable = false, length = 20)
    private String role;          // ADMIN or USER

    @Column(name = "display_name", length = 80)
    private String displayName;

    @Column(name = "last_login", length = 30)
    private String lastLogin;

    public AppUser() {}

    public AppUser(String username, String passwordHash, String salt, String role, String displayName) {
        this.username = username;
        this.passwordHash = passwordHash;
        this.salt = salt;
        this.role = role;
        this.displayName = displayName;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getSalt() { return salt; }
    public void setSalt(String salt) { this.salt = salt; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }

    public String getLastLogin() { return lastLogin; }
    public void setLastLogin(String lastLogin) { this.lastLogin = lastLogin; }
}
