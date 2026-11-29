package com.ecovibe.repository;

import com.ecovibe.model.Challenge;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChallengeRepository extends JpaRepository<Challenge, String> {
    List<Challenge> findByActive(Boolean active);
}

