package com.moneytrack.controller;

import com.moneytrack.model.AppSettings;
import com.moneytrack.service.MoneyTrackService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * SettingsController + HealthController
 *
 * GET  /api/settings          → get user settings
 * PUT  /api/settings          → update settings
 *
 * GET  /api/health            → health check (used by frontend to detect backend)
 * GET  /api/stats?month=YYYY-MM → server-side monthly stats
 */
@RestController
@RequestMapping("/api")
public class SettingsController {

    private final MoneyTrackService service;

    public SettingsController(MoneyTrackService service) {
        this.service = service;
    }

    // ── Health Check ───────────────────────────────
    /** GET /api/health — Frontend pings this to detect if backend is up */
    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
                "status",  "UP",
                "app",     "MoneyTrack Backend",
                "version", "1.0.0"
        );
    }

    // ── Settings ───────────────────────────────────
    /** GET /api/settings */
    @GetMapping("/settings")
    public AppSettings getSettings() {
        return service.getSettings();
    }

    /** PUT /api/settings */
    @PutMapping("/settings")
    public AppSettings updateSettings(@RequestBody AppSettings settings) {
        return service.saveSettings(settings);
    }

    // ── Stats ──────────────────────────────────────
    /** GET /api/stats?month=2026-11 — Server-side monthly summary */
    @GetMapping("/stats")
    public Map<String, Object> getStats(@RequestParam(defaultValue = "") String month) {
        if (month.isBlank()) {
            java.time.LocalDate now = java.time.LocalDate.now();
            month = String.format("%04d-%02d", now.getYear(), now.getMonthValue());
        }
        return service.getMonthStats(month);
    }
}
