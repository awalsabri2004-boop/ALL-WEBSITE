package com.moneytrack.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

/**
 * Budget entity — one row per (month, category) pair
 *
 * Example: month="2026-11", category="🍔 Food", limitAmount=500.00
 */
@Entity
@Table(name = "budgets",
       uniqueConstraints = @UniqueConstraint(columnNames = {"budget_month", "category"}))
public class Budget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "budget_month", length = 7)  // "YYYY-MM" — MONTH is reserved in H2 2.x
    private String month;

    @NotBlank
    @Column(length = 60)
    private String category;    // "🍔 Food"

    @Positive
    private Double limitAmount;

    // ── Constructors ──────────────────────────────
    public Budget() {}

    public Budget(String month, String category, Double limitAmount) {
        this.month       = month;
        this.category    = category;
        this.limitAmount = limitAmount;
    }

    // ── Getters & Setters ─────────────────────────
    public Long    getId()          { return id; }
    public void    setId(Long id)   { this.id = id; }

    public String  getMonth()       { return month; }
    public void    setMonth(String month)     { this.month = month; }

    public String  getCategory()    { return category; }
    public void    setCategory(String category) { this.category = category; }

    public Double  getLimitAmount() { return limitAmount; }
    public void    setLimitAmount(Double limitAmount) { this.limitAmount = limitAmount; }
}
