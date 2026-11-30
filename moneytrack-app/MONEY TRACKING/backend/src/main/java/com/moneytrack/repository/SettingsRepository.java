package com.moneytrack.repository;

import com.moneytrack.model.AppSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * SettingsRepository — single row (id=1)
 */
@Repository
public interface SettingsRepository extends JpaRepository<AppSettings, Long> {
    // Spring Data JPA handles findById(1L), save(), etc.
}
