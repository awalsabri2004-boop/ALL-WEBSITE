package com.moneytrack.controller;

import com.moneytrack.model.AppUser;
import com.moneytrack.service.MoneyTrackService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * Login / account endpoints.
 *
 * POST /api/auth/login     → check username + password, return a token
 * POST /api/auth/logout    → forget the token
 * POST /api/auth/register  → ADMIN ONLY: create account
 * GET  /api/users          → ADMIN ONLY: list accounts (never passwords)
 * GET  /api/users/count    → ADMIN ONLY: number of accounts
 */
@RestController
public class AuthController {

    private final MoneyTrackService service;

    public AuthController(MoneyTrackService service) {
        this.service = service;
    }

    /** ADMIN ONLY guard. Returns null when the caller is not the admin. */
    private AppUser requireAdmin(String authHeader) {
        String token = null;
        if (authHeader != null && authHeader.toLowerCase(Locale.ROOT).startsWith("bearer ")) {
            token = authHeader.substring(7).trim();
        }
        AppUser user = service.getUserByToken(token);
        if (user == null || !"ADMIN".equalsIgnoreCase(user.getRole())) return null;
        return user;
    }

    @SuppressWarnings("unchecked")
    @PostMapping("/api/auth/register")
    public ResponseEntity<?> register(@RequestHeader(value = "Authorization", required = false) String auth,
                                      @RequestBody Map<String, String> body) {
        if (requireAdmin(auth) == null) {
            return ResponseEntity.status(403).body("Admin only");
        }
        String username = body.get("username");
        String password = body.get("password");
        String role = body.get("role");
        String display = body.get("displayName");
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body("Username and password are required");
        }
        try {
            AppUser user = service.registerUser(username, password, role, display);
            return ResponseEntity.ok(publicUser(user));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    @PostMapping("/api/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        String password = body.get("password");
        if (username == null || password == null) {
            return ResponseEntity.badRequest().body("Username and password are required");
        }
        AppUser user = service.loginUser(username, password);
        if (user == null) {
            return ResponseEntity.status(401).body("Wrong username or password");
        }
        Map<String, Object> out = publicUser(user);
        out.put("token", service.createSession(user));
        return ResponseEntity.ok(out);
    }

    @PostMapping("/api/auth/logout")
    public ResponseEntity<?> logout(@RequestHeader(value = "Authorization", required = false) String auth) {
        String token = null;
        if (auth != null && auth.toLowerCase(Locale.ROOT).startsWith("bearer ")) {
            token = auth.substring(7).trim();
        }
        service.logout(token);
        return ResponseEntity.ok("Signed out");
    }

    @GetMapping("/api/users")
    public ResponseEntity<?> users(@RequestHeader(value = "Authorization", required = false) String auth) {
        if (requireAdmin(auth) == null) {
            return ResponseEntity.status(403).body("Admin only");
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (AppUser u : service.getAllUsers()) out.add(publicUser(u));
        return ResponseEntity.ok(out);
    }

    @GetMapping("/api/users/count")
    public ResponseEntity<?> count(@RequestHeader(value = "Authorization", required = false) String auth) {
        if (requireAdmin(auth) == null) {
            return ResponseEntity.status(403).body("Admin only");
        }
        return ResponseEntity.ok(service.getUserCount());
    }

    /** ADMIN ONLY: delete another account. You cannot delete yourself. */
    @DeleteMapping("/api/users/{id}")
    public ResponseEntity<?> delete(@RequestHeader(value = "Authorization", required = false) String auth,
                                    @PathVariable Long id) {
        AppUser admin = requireAdmin(auth);
        if (admin == null) {
            return ResponseEntity.status(403).body("Admin only");
        }
        if (id.equals(admin.getId())) {
            return ResponseEntity.badRequest().body("You cannot delete your own account");
        }
        Optional<AppUser> target = service.getAllUsers().stream()
                .filter(u -> id.equals(u.getId())).findFirst();
        if (target.isEmpty()) {
            return ResponseEntity.status(404).body("User not found");
        }
        if ("admin".equalsIgnoreCase(target.get().getUsername())) {
            return ResponseEntity.badRequest().body("The built-in admin cannot be deleted");
        }
        service.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    /** NEVER send passwordHash or salt to the browser. */
    private Map<String, Object> publicUser(AppUser u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("username", u.getUsername());
        m.put("role", u.getRole());
        m.put("displayName", u.getDisplayName());
        m.put("lastLogin", u.getLastLogin());
        m.put("password", "******** (hidden)");
        return m;
    }
}
