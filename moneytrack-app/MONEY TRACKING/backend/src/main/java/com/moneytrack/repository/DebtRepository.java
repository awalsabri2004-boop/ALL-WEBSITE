package com.moneytrack.repository;

import com.moneytrack.model.Debt;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DebtRepository extends JpaRepository<Debt, String> {
}
