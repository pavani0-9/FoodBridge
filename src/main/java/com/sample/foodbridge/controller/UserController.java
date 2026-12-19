package com.sample.foodbridge.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.List;

import com.sample.foodbridge.dto.*;
import com.sample.foodbridge.service.UserService;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(
            @RequestBody RegisterRequest request) {

        return ResponseEntity.ok(
            userService.register(request)
        );
    }

    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(
            @RequestBody LoginRequest request) {

        return ResponseEntity.ok(
            userService.login(request)
        );
    }

    @GetMapping("/agents")
    public ResponseEntity<List<UserResponse>> getDeliveryAgents() {
        return ResponseEntity.ok(userService.getDeliveryAgents());
    }
}
