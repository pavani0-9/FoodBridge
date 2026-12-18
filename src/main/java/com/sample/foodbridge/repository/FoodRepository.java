
package com.sample.foodbridge.repository;


import com.sample.foodbridge.models.FoodDonation;
import com.sample.foodbridge.models.FoodStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;



public interface FoodRepository
        extends JpaRepository<FoodDonation, Long> {

    List<FoodDonation> findByStatus(FoodStatus status);

    List<FoodDonation> findByDonorId(Long donorId);

    List<FoodDonation> findByRecipientId(Long recipientId);
}
