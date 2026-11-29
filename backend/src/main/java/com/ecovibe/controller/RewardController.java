package com.ecovibe.controller;

import com.ecovibe.model.Redemption;
import com.ecovibe.model.Reward;
import com.ecovibe.repository.RedemptionRepository;
import com.ecovibe.repository.RewardRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class RewardController {

    private final RewardRepository rewardRepository;
    private final RedemptionRepository redemptionRepository;

    public RewardController(RewardRepository rewardRepository, RedemptionRepository redemptionRepository) {
        this.rewardRepository = rewardRepository;
        this.redemptionRepository = redemptionRepository;
    }

    // Rewards
    @GetMapping("/rewards")
    public List<Reward> getRewards(@RequestParam(required = false) Boolean active) {
        if (active != null) {
            return rewardRepository.findByActive(active);
        }
        return rewardRepository.findAll();
    }

    @GetMapping("/rewards/{id}")
    public ResponseEntity<Reward> getRewardById(@PathVariable String id) {
        return rewardRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/rewards")
    public Reward createReward(@RequestBody Reward reward) {
        return rewardRepository.save(reward);
    }

    // Redemptions
    @GetMapping("/redemptions")
    public List<Redemption> getRedemptions(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return redemptionRepository.findByUserId(user_id);
        }
        return redemptionRepository.findAll();
    }

    @PostMapping("/redemptions")
    public Redemption createRedemption(@RequestBody Redemption redemption) {
        return redemptionRepository.save(redemption);
    }
}

