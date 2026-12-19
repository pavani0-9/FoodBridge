package com.sample.foodbridge.repository;

import com.sample.foodbridge.models.Delivery;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryRepository extends JpaRepository<Delivery, Long> {

    List<Delivery> findByAgentId(Long agentId);

    List<Delivery> findByRecipientId(Long recipientId);

    List<Delivery> findByDonorId(Long donorId);

    Optional<Delivery> findByFoodId(Long foodId);
}
