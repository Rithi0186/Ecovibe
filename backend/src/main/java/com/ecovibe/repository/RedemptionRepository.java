package com.ecovibe.repository;

import com.ecovibe.model.Redemption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RedemptionRepository extends JpaRepository<Redemption, String> {
    List<Redemption> findByUserId(String userId);
}

