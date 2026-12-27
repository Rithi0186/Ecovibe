package com.ecovibe.controller;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import com.ecovibe.security.ProfileAuthorizationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profiles")
@CrossOrigin(origins = "*")
public class ProfileController {

    private final ProfileRepository profileRepository;
    private final ProfileAuthorizationService authorizationService;

    public ProfileController(ProfileRepository profileRepository, ProfileAuthorizationService authorizationService) {
        this.profileRepository = profileRepository;
        this.authorizationService = authorizationService;
    }

    @GetMapping
    public List<Profile> getAllProfiles() {
        return profileRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Profile> getProfileById(@PathVariable String id) {
        return profileRepository.findById(id)
                .or(() -> profileRepository.findByStudentId(id))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Profile profile) {
        authorizationService.requireAdmin(authHeader);
        if (profile.getId() != null && profileRepository.existsById(profile.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Profile already exists"));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(profileRepository.save(profile));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Profile> updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> updates) {
        return ResponseEntity.ok(authorizationService.updateProfileAuthorized(authHeader, id, updates));
    }

    @PostMapping("/reset-leaderboard")
    public ResponseEntity<Map<String, Object>> resetLeaderboard(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        authorizationService.requireAdmin(authHeader);
        List<Profile> profiles = profileRepository.findAll();
        for (Profile p : profiles) {
            p.setEcoPoints(0);
            p.setStreak(0);
        }
        profileRepository.saveAll(profiles);
        return ResponseEntity.ok(Map.of(
                "resetCount", profiles.size(),
                "message", "Campus Leaderboard points reset to 0"
        ));
    }
}
