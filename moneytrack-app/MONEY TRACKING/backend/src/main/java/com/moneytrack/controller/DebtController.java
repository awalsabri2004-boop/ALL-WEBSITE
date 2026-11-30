package com.moneytrack.controller;

import com.moneytrack.model.Debt;
import com.moneytrack.service.MoneyTrackService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST endpoints for debts.
 *
 * GET    /api/debts        → all debts
 * POST   /api/debts        → create or update a debt (by id)
 * DELETE /api/debts/{id}   → delete one debt
 * DELETE /api/debts/all    → delete all debts
 * GET    /api/debts/summary → totals and payoff estimate
 */
@RestController
@RequestMapping("/api/debts")
public class DebtController {

    private final MoneyTrackService service;

    public DebtController(MoneyTrackService service) {
        this.service = service;
    }

    @GetMapping
    public List<Debt> getDebts() {
        return service.getAllDebts();
    }

    /** GET /api/debts/count — how many debts are saved */
    @GetMapping("/count")
    public long countDebts() {
        return service.getDebtCount();
    }

    @PostMapping
    public Debt saveDebt(@RequestBody Debt debt) {
        return service.saveDebt(debt);
    }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return service.getDebtSummary();
    }

    @DeleteMapping("/all")
    public ResponseEntity<Void> deleteAll() {
        service.deleteAllDebts();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDebt(@PathVariable String id) {
        service.deleteDebt(id);
        return ResponseEntity.noContent().build();
    }
}
