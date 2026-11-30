package com.moneytrack.model;

import jakarta.persistence.*;

/**
 * AppSettings entity — a single-row settings table (id always = 1)
 *
 * currency — "RM", "USD", "SGD", "EUR", "GBP"
 * name     — user's display name
 */
@Entity
@Table(name = "app_settings")
public class AppSettings {

    @Id
    private Long id = 1L;   // Always 1 — only one settings row

    private String currency = "RM";
    private String name     = "";

    // ── Constructors ──────────────────────────────
    public AppSettings() {}

    // ── Getters & Setters ─────────────────────────
    public Long   getId()       { return id; }
    public void   setId(Long id){ this.id = id; }

    public String getCurrency()          { return currency; }
    public void   setCurrency(String c)  { this.currency = c; }

    public String getName()              { return name; }
    public void   setName(String n)      { this.name = n; }
}
