package com.moneytrack.controller;

import com.moneytrack.model.Budget;
import com.moneytrack.service.MoneyTrackService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * BudgetController
 *
 * REST endpoints for monthly budgets.
 *
 * GET    /api/budgets              → all budgets
 * GET    /api/budgets?month=2026-11 → filtered by month
 * POST   /api/budgets              → create/update budget
 * DELETE /api/budgets/{id}         → delete one
 * DELETE /api/budgets/all          → delete all
 */
@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final MoneyTrackService service;

    public BudgetController(MoneyTrackService service) {
        this.service = service;
    }

    /** GET /api/budgets  or  GET /api/budgets?month=2026-11 */
    @GetMapping
    public List<Budget> getBudgets(@RequestParam(required = false) String month) {
        if (month != null && !month.isBlank()) {
            return service.getBudgetsByMonth(month);
        }
        return service.getAllBudgets();
    }

    /** POST /api/budgets — Set or update a budget */
    @PostMapping
    public Budget saveBudget(@Valid @RequestBody Budget budget) {
        return service.saveBudget(budget);
    }

    /** DELETE /api/budgets/all — Clear all budgets */
    @DeleteMapping("/all")
    public ResponseEntity<Void> deleteAll() {
        service.deleteAllBudgets();
        return ResponseEntity.noContent().build();
    }

    /** DELETE /api/budgets/{id} — Delete one budget */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBudget(@PathVariable Long id) {
        service.deleteBudget(id);
        return ResponseEntity.noContent().build();
    }
}
