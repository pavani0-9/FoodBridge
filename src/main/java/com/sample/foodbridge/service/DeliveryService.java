package com.sample.foodbridge.service;

import com.sample.foodbridge.dto.DeliveryResponse;
import com.sample.foodbridge.models.Delivery;
import com.sample.foodbridge.models.DeliveryStatus;
import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.models.FoodStatus;
import com.sample.foodbridge.models.Role;
import com.sample.foodbridge.models.User;
import com.sample.foodbridge.repository.DeliveryRepository;
import com.sample.foodbridge.repository.FoodRepository;
import com.sample.foodbridge.repository.UserRepository;
import java.security.MessageDigest;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DeliveryService {

    private final DeliveryRepository deliveryRepository;
    private final FoodRepository foodRepository;
    private final UserRepository userRepository;

    public DeliveryService(
            DeliveryRepository deliveryRepository,
            FoodRepository foodRepository,
            UserRepository userRepository) {
        this.deliveryRepository = deliveryRepository;
        this.foodRepository = foodRepository;
        this.userRepository = userRepository;
    }

    public List<DeliveryResponse> getForAgent(Long agentId) {
        requireRole(agentId, Role.DELIVERY_AGENT);
        return deliveryRepository.findByAgentId(agentId).stream()
                .map(delivery -> toResponse(delivery, false))
                .toList();
    }

    public List<DeliveryResponse> getForRecipient(Long recipientId) {
        requireRole(recipientId, Role.RECIPIENT);
        return deliveryRepository.findByRecipientId(recipientId).stream()
                .map(delivery -> toResponse(delivery, true))
                .toList();
    }

    public List<DeliveryResponse> getForDonor(Long donorId) {
        requireRole(donorId, Role.DONOR);
        return deliveryRepository.findByDonorId(donorId).stream()
                .map(delivery -> toResponse(delivery, false))
                .toList();
    }

    public DeliveryResponse markArrived(Long deliveryId, Long agentId) {
        Delivery delivery = getAssignedDelivery(deliveryId, agentId);
        if (delivery.getStatus() != DeliveryStatus.ASSIGNED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Delivery is not awaiting arrival");
        }
        delivery.setStatus(DeliveryStatus.ARRIVED);
        return toResponse(deliveryRepository.save(delivery), false);
    }

    @Transactional
    public DeliveryResponse complete(Long deliveryId, Long agentId, String otp) {
        Delivery delivery = getAssignedDelivery(deliveryId, agentId);
        if (delivery.getStatus() != DeliveryStatus.ARRIVED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Mark arrival before completing delivery");
        }
        if (otp == null || !MessageDigest.isEqual(
                delivery.getOtp().getBytes(),
                otp.getBytes())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Invalid delivery code");
        }

        FoodDonation food = foodRepository.findById(delivery.getFoodId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Food donation not found"));
        food.setStatus(FoodStatus.COMPLETED);
        foodRepository.save(food);

        delivery.setStatus(DeliveryStatus.DELIVERED);
        delivery.setOtp("");
        return toResponse(deliveryRepository.save(delivery), false);
    }

    private Delivery getAssignedDelivery(Long deliveryId, Long agentId) {
        requireRole(agentId, Role.DELIVERY_AGENT);
        Delivery delivery = deliveryRepository.findById(deliveryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Delivery not found"));
        if (!delivery.getAgentId().equals(agentId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Delivery is assigned to another agent");
        }
        return delivery;
    }

    private void requireRole(Long userId, Role role) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() != role) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "User does not have the required role");
        }
    }

    private DeliveryResponse toResponse(Delivery delivery, boolean includeOtp) {
        FoodDonation food = foodRepository.findById(delivery.getFoodId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Food donation not found"));
        User donor = getUser(delivery.getDonorId());
        User recipient = getUser(delivery.getRecipientId());
        User agent = getUser(delivery.getAgentId());
        return new DeliveryResponse(
                delivery.getId(),
                food.getId(),
                food.getFoodName(),
                food.getCategory(),
                food.getQuantity(),
                food.getLocation(),
                food.getExpiryDate(),
                food.getExpiryTime(),
                delivery.getDonorId(),
                donor.getName(),
                donor.getEmail(),
                delivery.getRecipientId(),
                recipient.getName(),
                recipient.getEmail(),
                delivery.getAgentId(),
                agent.getName(),
                agent.getEmail(),
                delivery.getStatus().name().toLowerCase(),
                delivery.getTipAmount(),
                includeOtp ? delivery.getOtp() : null);
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
    }
}
