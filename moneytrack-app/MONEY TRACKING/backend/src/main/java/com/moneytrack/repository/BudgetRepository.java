package com.moneytrack.repository;

import com.moneytrack.model.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * BudgetRepository
 */
@Repository
public interface BudgetRepository extends JpaRepository<Budget, Long> {

    /** Get all budgets for a specific month */
    List<Budget> findByMonth(String month);

    /** Find a specific budget by month + category */
    Optional<Budget> findByMonthAndCategory(String month, String category);

    /** Delete all budgets for a month */
    void deleteByMonth(String month);
}
