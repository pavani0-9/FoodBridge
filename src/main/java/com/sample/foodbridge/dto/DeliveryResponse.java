package com.sample.foodbridge.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.math.BigDecimal;

public record DeliveryResponse(
        Long id,
        Long foodId,
        String foodName,
        String category,
        String quantity,
        String location,
        LocalDate expiryDate,
        LocalTime expiryTime,
        Long donorId,
        String donorName,
        String donorEmail,
        Long recipientId,
        String recipientName,
        String recipientEmail,
        Long agentId,
        String agentName,
        String agentEmail,
        String status,
        BigDecimal tipAmount,
        String otp) {
}
