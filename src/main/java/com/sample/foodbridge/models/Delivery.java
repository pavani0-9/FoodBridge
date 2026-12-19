package com.sample.foodbridge.models;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "deliveries")
public class Delivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long foodId;

    @Column(nullable = false)
    private Long donorId;

    @Column(nullable = false)
    private Long recipientId;

    @Column(nullable = false)
    private Long agentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DeliveryStatus status = DeliveryStatus.ASSIGNED;

    @Column(nullable = false)
    private String otp;

    @Column(precision = 7, scale = 2)
    private BigDecimal tipAmount = BigDecimal.ZERO;

    public Long getId() { return id; }
    public Long getFoodId() { return foodId; }
    public Long getDonorId() { return donorId; }
    public Long getRecipientId() { return recipientId; }
    public Long getAgentId() { return agentId; }
    public DeliveryStatus getStatus() { return status; }
    public String getOtp() { return otp; }
    public BigDecimal getTipAmount() {
        return tipAmount == null ? BigDecimal.ZERO : tipAmount;
    }
    public void setFoodId(Long foodId) { this.foodId = foodId; }
    public void setDonorId(Long donorId) { this.donorId = donorId; }
    public void setRecipientId(Long recipientId) { this.recipientId = recipientId; }
    public void setAgentId(Long agentId) { this.agentId = agentId; }
    public void setStatus(DeliveryStatus status) { this.status = status; }
    public void setOtp(String otp) { this.otp = otp; }
    public void setTipAmount(BigDecimal tipAmount) { this.tipAmount = tipAmount; }
}
