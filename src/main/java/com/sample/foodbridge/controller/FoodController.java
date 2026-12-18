
package com.sample.foodbridge.controller;

import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.service.FoodService;

import org.springframework.web.bind.annotation.*;
import java.util.List;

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
            @RequestParam Long recipientId) {
        return foodService.reserveFood(id, recipientId);
    }

    @PutMapping("/{id}/complete")
    public FoodDonation completeFood(@PathVariable Long id) {
        return foodService.completeFood(id);
    }

    @DeleteMapping("/{id}")
    public void deleteFood(@PathVariable Long id) {
        foodService.deleteFood(id);
    }
}
