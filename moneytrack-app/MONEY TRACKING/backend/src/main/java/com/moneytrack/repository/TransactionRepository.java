package com.moneytrack.repository;

import com.moneytrack.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * TransactionRepository
 *
 * Spring Data JPA automatically generates SQL queries from method names.
 * No implementation needed — Spring handles it at runtime.
 */
@Repository
public interface TransactionRepository extends JpaRepository<Transaction, String> {

    /** Get all transactions for a given month prefix e.g. "2026-11" */
    List<Transaction> findByDateStartingWithOrderByDateDesc(String monthPrefix);

    /** Get all income transactions */
    List<Transaction> findByTypeOrderByDateDesc(String type);

    /** Get transactions by type AND month */
    @Query("SELECT t FROM Transaction t WHERE t.type = :type AND t.date LIKE :monthPrefix% ORDER BY t.date DESC")
    List<Transaction> findByTypeAndMonth(String type, String monthPrefix);

    /** Sum of amounts by type */
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.type = :type AND t.date LIKE :monthPrefix%")
    Double sumByTypeAndMonth(String type, String monthPrefix);

    /** Count transactions in a month */
    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.date LIKE :monthPrefix%")
    Long countByMonth(String monthPrefix);

    /** Delete all (for clear data) */
    void deleteAll();
}
