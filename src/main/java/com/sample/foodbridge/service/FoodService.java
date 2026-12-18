

package com.sample.foodbridge.service;

import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.models.FoodStatus;
import com.sample.foodbridge.repository.FoodRepository;

import org.springframework.stereotype.Service;
import java.util.List;


@Service
public class FoodService {

    private final FoodRepository foodRepository;

    public FoodService(FoodRepository foodRepository) {
        this.foodRepository = foodRepository;
    }

    public FoodDonation addFood(FoodDonation food) {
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

    public FoodDonation reserveFood(Long id, Long recipientId) {
        FoodDonation food = foodRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Food donation not found"));

        if (food.getStatus() != FoodStatus.AVAILABLE) {
            throw new RuntimeException("Food is not available");
        }

        food.setStatus(FoodStatus.RESERVED);
        food.setRecipientId(recipientId);

        return foodRepository.save(food);
    }

    public FoodDonation completeFood(Long id) {
        FoodDonation food = foodRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Food donation not found"));

        if (food.getStatus() != FoodStatus.RESERVED) {
            throw new RuntimeException("Food is not reserved");
        }

        food.setStatus(FoodStatus.COMPLETED);

        return foodRepository.save(food);
    }

    public void deleteFood(Long id) {
        foodRepository.deleteById(id);
    }
}
