package com.moneytrack.service;

import com.moneytrack.model.*;
import com.moneytrack.repository.*;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * MoneyTrackService
 *
 * Business logic layer — sits between controllers and repositories.
 * Controllers call service methods; service calls repositories.
 */
@Service
@Transactional
public class MoneyTrackService {

    private final TransactionRepository txRepo;
    private final BudgetRepository      budgetRepo;
    private final SettingsRepository    settingsRepo;
    private final DebtRepository        debtRepo;
    private final UserRepository        userRepo;

    /** Login tokens: token -> username. Lost on restart, so users sign in again. */
    private final Map<String, String> sessions = new ConcurrentHashMap<>();

    public MoneyTrackService(TransactionRepository txRepo,
                             BudgetRepository budgetRepo,
                             SettingsRepository settingsRepo,
                             DebtRepository debtRepo,
                             UserRepository userRepo) {
        this.txRepo       = txRepo;
        this.budgetRepo   = budgetRepo;
        this.settingsRepo = settingsRepo;
        this.debtRepo     = debtRepo;
        this.userRepo     = userRepo;
    }

    /** Create the first admin account on first run. */
    @PostConstruct
    public void seedAdmin() {
        if (!userRepo.existsByUsername("admin")) {
            AppUser admin = createUser("admin", "admin123", "ADMIN", "Administrator");
            userRepo.save(admin);
        }
    }

    /* ═════════════════════════════════════
       TRANSACTIONS
    ═════════════════════════════════════ */

    /** Get ALL transactions (sorted newest first) */
    public List<Transaction> getAllTransactions() {
        return txRepo.findAll().stream()
                .sorted(Comparator.comparing(Transaction::getDate).reversed())
                .toList();
    }

    /** Get transactions for a specific month "YYYY-MM" */
    public List<Transaction> getTransactionsByMonth(String month) {
        return txRepo.findByDateStartingWithOrderByDateDesc(month);
    }

    /** Save a new transaction (or update existing if id matches) */
    public Transaction saveTransaction(Transaction tx) {
        if (tx.getId() == null || tx.getId().isBlank()) {
            tx.setId(UUID.randomUUID().toString());
        }
        return txRepo.save(tx);
    }

    /** Delete a transaction by id */
    public void deleteTransaction(String id) {
        txRepo.deleteById(id);
    }

    /** Delete ALL transactions */
    public void deleteAllTransactions() {
        txRepo.deleteAll();
    }

    /* ═════════════════════════════════════
       BUDGETS
    ═════════════════════════════════════ */

    /** Get ALL budgets */
    public List<Budget> getAllBudgets() {
        return budgetRepo.findAll();
    }

    /** Get budgets for a specific month */
    public List<Budget> getBudgetsByMonth(String month) {
        return budgetRepo.findByMonth(month);
    }

    /** Save or update a budget (upsert by month+category) */
    public Budget saveBudget(Budget budget) {
        Optional<Budget> existing = budgetRepo.findByMonthAndCategory(
                budget.getMonth(), budget.getCategory());
        if (existing.isPresent()) {
            Budget b = existing.get();
            b.setLimitAmount(budget.getLimitAmount());
            return budgetRepo.save(b);
        }
        return budgetRepo.save(budget);
    }

    /** Delete a budget by id */
    public void deleteBudget(Long id) {
        budgetRepo.deleteById(id);
    }

    /** Delete ALL budgets */
    public void deleteAllBudgets() {
        budgetRepo.deleteAll();
    }

    /* ═════════════════════════════════════
       DEBTS
    ═════════════════════════════════════ */

    /** Get ALL debts */
    public List<Debt> getAllDebts() {
        return debtRepo.findAll();
    }

    /** Count debts */
    public long getDebtCount() {
        return debtRepo.count();
    }

    /** Create or update a debt (upsert by id) */
    public Debt saveDebt(Debt debt) {
        if (debt.getId() == null || debt.getId().isBlank()) {
            debt.setId(UUID.randomUUID().toString());
        }
        if (debt.getPaidAmount() == null) debt.setPaidAmount(0.0);
        if (debt.getMonthlyPayment() == null) debt.setMonthlyPayment(0.0);
        return debtRepo.save(debt);
    }

    /** Delete a debt by id */
    public void deleteDebt(String id) {
        debtRepo.deleteById(id);
    }

    /** Delete ALL debts */
    public void deleteAllDebts() {
        debtRepo.deleteAll();
    }

    /** Totals and payoff estimate */
    public Map<String, Object> getDebtSummary() {
        double total = 0.0, paid = 0.0, monthly = 0.0;
        for (Debt d : debtRepo.findAll()) {
            total   += Optional.ofNullable(d.getTotalAmount()).orElse(0.0);
            paid    += Optional.ofNullable(d.getPaidAmount()).orElse(0.0);
            monthly += Optional.ofNullable(d.getMonthlyPayment()).orElse(0.0);
        }
        double remaining = total - paid;
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("total", total);
        s.put("paid", paid);
        s.put("remaining", remaining);
        s.put("monthlyPayment", monthly);
        s.put("monthsLeft", monthly > 0 ? Math.ceil(remaining / monthly) : 0);
        s.put("paidPercent", total > 0 ? Math.min(paid / total * 100, 100) : 0);
        return s;
    }

    /* ═════════════════════════════════════
       SETTINGS
    ═════════════════════════════════════ */

    /* ═════════════════════════════════════
       USERS / LOGIN
    ═════════════════════════════════════ */

    private AppUser createUser(String username, String password, String role, String display) {
        String salt = randomSalt();
        String hash = sha256(salt + password);
        AppUser u = new AppUser(username, hash, salt,
                role == null || role.isBlank() ? "USER" : role.toUpperCase(),
                display == null || display.isBlank() ? username : display);
        return u;
    }

    /** Register a new account */
    public AppUser registerUser(String username, String password, String role, String display) {
        String name = username.trim().toLowerCase(Locale.ROOT);
        if (userRepo.existsByUsername(name)) {
            throw new IllegalArgumentException("Username already exists");
        }
        return userRepo.save(createUser(name, password, role, display));
    }

    /** Check login. Returns the user when correct, null when wrong. */
    public AppUser loginUser(String username, String password) {
        Optional<AppUser> found = userRepo.findByUsername(username.trim().toLowerCase(Locale.ROOT));
        if (found.isEmpty()) return null;
        AppUser u = found.get();
        if (!sha256(u.getSalt() + password).equals(u.getPasswordHash())) return null;
        u.setLastLogin(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
        return userRepo.save(u);
    }

    /** Give a signed-in user a secret token for the browser to send back. */
    public String createSession(AppUser user) {
        String token = UUID.randomUUID().toString().replace("-", "");
        sessions.put(token, user.getUsername());
        return token;
    }

    /** Find which account owns this token. */
    public AppUser getUserByToken(String token) {
        if (token == null || token.isBlank()) return null;
        String username = sessions.get(token.trim());
        if (username == null) return null;
        return userRepo.findByUsername(username).orElse(null);
    }

    /** Sign out: forget this token. */
    public void logout(String token) {
        if (token != null) sessions.remove(token.trim());
    }

    public List<AppUser> getAllUsers() {
        return userRepo.findAll();
    }

    public long getUserCount() {
        return userRepo.count();
    }

    /** Delete an account by id */
    public void deleteUser(Long id) {
        userRepo.deleteById(id);
    }

    private String randomSalt() {
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        return toHex(bytes);
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return toHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Hash error", e);
        }
    }

    private String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    /** Get settings (creates default if not exists) */
    public AppSettings getSettings() {
        return settingsRepo.findById(1L).orElseGet(() -> {
            AppSettings s = new AppSettings();
            return settingsRepo.save(s);
        });
    }

    /** Save settings */
    public AppSettings saveSettings(AppSettings settings) {
        settings.setId(1L); // Always id=1
        return settingsRepo.save(settings);
    }

    /* ═════════════════════════════════════
       STATS (server-side calculation)
    ═════════════════════════════════════ */

    /** Get summary stats for a given month */
    public Map<String, Object> getMonthStats(String month) {
        double income  = Optional.ofNullable(txRepo.sumByTypeAndMonth("income",  month)).orElse(0.0);
        double expense = Optional.ofNullable(txRepo.sumByTypeAndMonth("expense", month)).orElse(0.0);
        long   count   = Optional.ofNullable(txRepo.countByMonth(month)).orElse(0L);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("month",   month);
        stats.put("income",  income);
        stats.put("expense", expense);
        stats.put("balance", income - expense);
        stats.put("count",   count);
        stats.put("savingsRate", income > 0 ? Math.max(0, (income - expense) / income * 100) : 0);
        return stats;
    }
}
