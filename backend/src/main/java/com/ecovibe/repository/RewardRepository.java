package com.ecovibe.repository;

import com.ecovibe.model.Reward;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RewardRepository extends JpaRepository<Reward, String> {
    List<Reward> findByActive(Boolean active);
}

