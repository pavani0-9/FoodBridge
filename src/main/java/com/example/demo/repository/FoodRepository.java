
package com.example.demo.repository;

import com.example.demo.model.FoodDonation;
import com.example.demo.model.FoodStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FoodRepository
        extends JpaRepository<FoodDonation, Long> {

    List<FoodDonation> findByStatus(FoodStatus status);

    List<FoodDonation> findByDonorId(Long donorId);

    List<FoodDonation> findByRecipientId(Long recipientId);
}
