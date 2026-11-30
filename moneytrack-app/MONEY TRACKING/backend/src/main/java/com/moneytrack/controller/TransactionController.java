package com.moneytrack.controller;

import com.moneytrack.model.Transaction;
import com.moneytrack.service.MoneyTrackService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * TransactionController
 *
 * REST endpoints for transactions.
 *
 * GET    /api/transactions              → all transactions
 * GET    /api/transactions?month=2026-11 → filtered by month
 * POST   /api/transactions              → create/save transaction
 * DELETE /api/transactions/{id}         → delete one
 * DELETE /api/transactions/all          → delete all
 */
@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final MoneyTrackService service;

    public TransactionController(MoneyTrackService service) {
        this.service = service;
    }

    /** GET /api/transactions  or  GET /api/transactions?month=2026-11 */
    @GetMapping
    public List<Transaction> getTransactions(@RequestParam(required = false) String month) {
        if (month != null && !month.isBlank()) {
            return service.getTransactionsByMonth(month);
        }
        return service.getAllTransactions();
    }

    /** POST /api/transactions — Create or update a transaction */
    @PostMapping
    public Transaction createTransaction(@Valid @RequestBody Transaction tx) {
        return service.saveTransaction(tx);
    }

    /** DELETE /api/transactions/all — Clear all data */
    @DeleteMapping("/all")
    public ResponseEntity<Void> deleteAll() {
        service.deleteAllTransactions();
        return ResponseEntity.noContent().build();
    }

    /** DELETE /api/transactions/{id} — Delete one */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable String id) {
        service.deleteTransaction(id);
        return ResponseEntity.noContent().build();
    }
}
