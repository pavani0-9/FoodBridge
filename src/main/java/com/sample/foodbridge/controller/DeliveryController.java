package com.sample.foodbridge.controller;

import com.sample.foodbridge.dto.DeliveryResponse;
import com.sample.foodbridge.service.DeliveryService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/deliveries")
@CrossOrigin(origins = "http://localhost:5173")
public class DeliveryController {

    private final DeliveryService deliveryService;

    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @GetMapping("/agent/{agentId}")
    public List<DeliveryResponse> getForAgent(@PathVariable Long agentId) {
        return deliveryService.getForAgent(agentId);
    }

    @GetMapping("/recipient/{recipientId}")
    public List<DeliveryResponse> getForRecipient(@PathVariable Long recipientId) {
        return deliveryService.getForRecipient(recipientId);
    }

    @GetMapping("/donor/{donorId}")
    public List<DeliveryResponse> getForDonor(@PathVariable Long donorId) {
        return deliveryService.getForDonor(donorId);
    }

    @PutMapping("/{id}/arrive")
    public DeliveryResponse markArrived(
            @PathVariable Long id,
            @RequestParam Long agentId) {
        return deliveryService.markArrived(id, agentId);
    }

    @PutMapping("/{id}/complete")
    public DeliveryResponse complete(
            @PathVariable Long id,
            @RequestParam Long agentId,
            @RequestParam String otp) {
        return deliveryService.complete(id, agentId, otp);
    }
}
