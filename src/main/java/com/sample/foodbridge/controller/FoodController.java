
package com.sample.foodbridge.controller;

import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.service.FoodService;

import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.math.BigDecimal;

@RestController
@RequestMapping("/api/foods")
@CrossOrigin(origins = "http://localhost:5173")
public class FoodController {

    private final FoodService foodService;

    public FoodController(FoodService foodService) {
        this.foodService = foodService;
    }

    @PostMapping
    public FoodDonation addFood(@RequestBody FoodDonation food) {
        return foodService.addFood(food);
    }

    @GetMapping
    public List<FoodDonation> getAllFoods() {
        return foodService.getAllFoods();
    }

    @GetMapping("/available")
    public List<FoodDonation> getAvailableFoods() {
        return foodService.getAvailableFoods();
    }

    @GetMapping("/donor/{donorId}")
    public List<FoodDonation> getFoodsByDonor(
            @PathVariable Long donorId) {
        return foodService.getFoodsByDonor(donorId);
    }

    @GetMapping("/recipient/{recipientId}")
    public List<FoodDonation> getFoodsByRecipient(
            @PathVariable Long recipientId) {
        return foodService.getFoodsByRecipient(recipientId);
    }

    @PutMapping("/{id}/reserve")
    public FoodDonation reserveFood(
            @PathVariable Long id,
            @RequestParam Long recipientId,
            @RequestParam Long agentId,
            @RequestParam(defaultValue = "0") BigDecimal tipAmount) {
        return foodService.reserveFood(id, recipientId, agentId, tipAmount);
    }

    @DeleteMapping("/{id}")
    public void deleteFood(@PathVariable Long id) {
        foodService.deleteFood(id);
    }
}
