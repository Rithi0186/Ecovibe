package com.ecovibe.repository;

import com.ecovibe.model.DriveParticipation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DriveParticipationRepository extends JpaRepository<DriveParticipation, String> {
    List<DriveParticipation> findByUserId(String userId);
    List<DriveParticipation> findByDriveId(String driveId);
    Optional<DriveParticipation> findByDriveIdAndUserId(String driveId, String userId);
}

