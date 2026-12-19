

package com.sample.foodbridge.service;

import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.models.FoodStatus;
import com.sample.foodbridge.models.Delivery;
import com.sample.foodbridge.models.Role;
import com.sample.foodbridge.models.User;
import com.sample.foodbridge.repository.DeliveryRepository;
import com.sample.foodbridge.repository.FoodRepository;
import com.sample.foodbridge.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.math.BigDecimal;
import java.util.List;


@Service
public class FoodService {

    private final FoodRepository foodRepository;
    private final DeliveryRepository deliveryRepository;
    private final UserRepository userRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    public FoodService(
            FoodRepository foodRepository,
            DeliveryRepository deliveryRepository,
            UserRepository userRepository) {
        this.foodRepository = foodRepository;
        this.deliveryRepository = deliveryRepository;
        this.userRepository = userRepository;
    }

    public FoodDonation addFood(FoodDonation food) {
        User donor = userRepository.findById(food.getDonorId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Donor not found"));
        if (donor.getRole() != Role.DONOR) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Only donors can publish food");
        }
        food.setStatus(FoodStatus.AVAILABLE);
        return foodRepository.save(food);
    }

    public List<FoodDonation> getAllFoods() {
        return foodRepository.findAll();
    }

    public List<FoodDonation> getAvailableFoods() {
        return foodRepository.findByStatus(FoodStatus.AVAILABLE);
    }

    public List<FoodDonation> getFoodsByDonor(Long donorId) {
        return foodRepository.findByDonorId(donorId);
    }

    public List<FoodDonation> getFoodsByRecipient(Long recipientId) {
        return foodRepository.findByRecipientId(recipientId);
    }

    @Transactional
    public FoodDonation reserveFood(
            Long id, Long recipientId, Long agentId, BigDecimal tipAmount) {
        FoodDonation food = foodRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Food donation not found"));

        if (food.getStatus() != FoodStatus.AVAILABLE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Food is not available");
        }

        User recipient = userRepository.findById(recipientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Recipient not found"));
        User agent = userRepository.findById(agentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Delivery agent not found"));
        User donor = userRepository.findById(food.getDonorId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Donor not found"));
        if (recipient.getRole() != Role.RECIPIENT ||
                agent.getRole() != Role.DELIVERY_AGENT ||
                donor.getRole() != Role.DONOR) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid recipient or delivery agent");
        }
        if (tipAmount == null || tipAmount.signum() < 0 ||
                tipAmount.compareTo(BigDecimal.valueOf(500)) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Tip must be between 0 and 500");
        }

        food.setStatus(FoodStatus.RESERVED);
        food.setRecipientId(recipientId);
        FoodDonation reservedFood = foodRepository.save(food);

        Delivery delivery = new Delivery();
        delivery.setFoodId(reservedFood.getId());
        delivery.setDonorId(reservedFood.getDonorId());
        delivery.setRecipientId(recipientId);
        delivery.setAgentId(agentId);
        delivery.setOtp(String.format("%06d", secureRandom.nextInt(1_000_000)));
        delivery.setTipAmount(tipAmount);
        deliveryRepository.save(delivery);

        return reservedFood;
    }

    public void deleteFood(Long id) {
        foodRepository.deleteById(id);
    }
}
