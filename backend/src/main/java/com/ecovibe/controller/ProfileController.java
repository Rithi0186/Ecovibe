package com.ecovibe.controller;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profiles")
@CrossOrigin(origins = "*")
public class ProfileController {

    private final ProfileRepository profileRepository;

    public ProfileController(ProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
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
    public Profile createProfile(@RequestBody Profile profile) {
        return profileRepository.save(profile);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Profile> updateProfile(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return profileRepository.findById(id).map(p -> {
            if (updates.containsKey("name")) p.setName((String) updates.get("name"));
            if (updates.containsKey("department")) p.setDepartment((String) updates.get("department"));
            if (updates.containsKey("year")) p.setYear(((Number) updates.get("year")).intValue());
            if (updates.containsKey("eco_points") || updates.containsKey("ecoPoints")) {
                Object val = updates.containsKey("eco_points") ? updates.get("eco_points") : updates.get("ecoPoints");
                p.setEcoPoints(((Number) val).intValue());
            }
            if (updates.containsKey("streak")) p.setStreak(((Number) updates.get("streak")).intValue());
            if (updates.containsKey("avatar_url") || updates.containsKey("avatarUrl")) {
                Object val = updates.containsKey("avatar_url") ? updates.get("avatar_url") : updates.get("avatarUrl");
                p.setAvatarUrl((String) val);
            }
            if (updates.containsKey("role")) p.setRole((String) updates.get("role"));
            return ResponseEntity.ok(profileRepository.save(p));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/reset-leaderboard")
    public ResponseEntity<Map<String, Object>> resetLeaderboard() {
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

