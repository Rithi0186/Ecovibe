package com.ecovibe.repository;

import com.ecovibe.model.ChallengeCompletion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ChallengeCompletionRepository extends JpaRepository<ChallengeCompletion, String> {
    List<ChallengeCompletion> findByUserId(String userId);
    Optional<ChallengeCompletion> findByChallengeIdAndUserIdAndCompletedDate(String challengeId, String userId, String completedDate);
}

