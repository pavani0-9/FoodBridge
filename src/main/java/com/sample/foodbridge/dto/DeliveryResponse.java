package com.sample.foodbridge.dto;

import java.time.LocalDate;
import java.time.LocalTime;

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
        Long recipientId,
        Long agentId,
        String status,
        String otp) {
}
