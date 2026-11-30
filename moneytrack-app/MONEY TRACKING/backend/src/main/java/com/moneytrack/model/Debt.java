package com.moneytrack.model;

import jakarta.persistence.*;

/**
 * Debt entity — one row per debt (loan, credit card, money owed to someone).
 *
 * Remaining balance is calculated as totalAmount - paidAmount.
 * Column names are prefixed to avoid H2 2.x reserved words.
 */
@Entity
@Table(name = "debts")
public class Debt {

    @Id
    private String id;

    @Column(name = "debt_name", nullable = false, length = 100)
    private String name;

    @Column(name = "total_amount")
    private Double totalAmount;

    @Column(name = "paid_amount")
    private Double paidAmount;

    @Column(name = "monthly_payment")
    private Double monthlyPayment;

    @Column(name = "debt_note", length = 200)
    private String note;

    public Debt() {}

    public Debt(String id, String name, Double totalAmount, Double paidAmount,
                Double monthlyPayment, String note) {
        this.id = id;
        this.name = name;
        this.totalAmount = totalAmount;
        this.paidAmount = paidAmount;
        this.monthlyPayment = monthlyPayment;
        this.note = note;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }

    public Double getPaidAmount() { return paidAmount; }
    public void setPaidAmount(Double paidAmount) { this.paidAmount = paidAmount; }

    public Double getMonthlyPayment() { return monthlyPayment; }
    public void setMonthlyPayment(Double monthlyPayment) { this.monthlyPayment = monthlyPayment; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
