package com.ecovibe.repository;

import com.ecovibe.model.Profile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProfileRepository extends JpaRepository<Profile, String> {
    Optional<Profile> findByStudentId(String studentId);
    Optional<Profile> findByStudentIdIgnoreCase(String studentId);
    Optional<Profile> findByContactEmailIgnoreCase(String contactEmail);
    Optional<Profile> findBySupabaseUserId(String supabaseUserId);
}
