package com.ecovibe.controller;

import com.ecovibe.model.Badge;
import com.ecovibe.model.UserBadge;
import com.ecovibe.repository.BadgeRepository;
import com.ecovibe.repository.UserBadgeRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class BadgeController {

    private final BadgeRepository badgeRepository;
    private final UserBadgeRepository userBadgeRepository;

    public BadgeController(BadgeRepository badgeRepository, UserBadgeRepository userBadgeRepository) {
        this.badgeRepository = badgeRepository;
        this.userBadgeRepository = userBadgeRepository;
    }

    @GetMapping("/badges")
    public List<Badge> getAllBadges() {
        return badgeRepository.findAll();
    }

    @PostMapping("/badges")
    public Badge createBadge(@RequestBody Badge badge) {
        return badgeRepository.save(badge);
    }

    @GetMapping("/user-badges")
    public List<UserBadge> getUserBadges(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return userBadgeRepository.findByUserId(user_id);
        }
        return userBadgeRepository.findAll();
    }

    @PostMapping("/user-badges")
    public UserBadge awardBadge(@RequestBody UserBadge userBadge) {
        return userBadgeRepository.findByUserIdAndBadgeId(userBadge.getUserId(), userBadge.getBadgeId())
                .orElseGet(() -> userBadgeRepository.save(userBadge));
    }
}

