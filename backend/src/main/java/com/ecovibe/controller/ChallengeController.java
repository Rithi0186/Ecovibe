package com.ecovibe.controller;

import com.ecovibe.model.Challenge;
import com.ecovibe.model.ChallengeCompletion;
import com.ecovibe.repository.ChallengeCompletionRepository;
import com.ecovibe.repository.ChallengeRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ChallengeController {

    private final ChallengeRepository challengeRepository;
    private final ChallengeCompletionRepository completionRepository;

    public ChallengeController(ChallengeRepository challengeRepository,
                               ChallengeCompletionRepository completionRepository) {
        this.challengeRepository = challengeRepository;
        this.completionRepository = completionRepository;
    }

    // Challenges
    @GetMapping("/challenges")
    public List<Challenge> getChallenges(@RequestParam(required = false) Boolean active) {
        if (active != null) {
            return challengeRepository.findByActive(active);
        }
        return challengeRepository.findAll();
    }

    @GetMapping("/challenges/{id}")
    public ResponseEntity<Challenge> getChallengeById(@PathVariable String id) {
        return challengeRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/challenges")
    public Challenge createChallenge(@RequestBody Challenge challenge) {
        return challengeRepository.save(challenge);
    }

    // Challenge Completions
    @GetMapping("/challenge-completions")
    public List<ChallengeCompletion> getCompletions(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return completionRepository.findByUserId(user_id);
        }
        return completionRepository.findAll();
    }

    @PostMapping("/challenge-completions")
    public ChallengeCompletion submitCompletion(@RequestBody ChallengeCompletion completion) {
        return completionRepository.save(completion);
    }

    @PutMapping("/challenge-completions/{id}")
    public ResponseEntity<ChallengeCompletion> updateCompletion(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return completionRepository.findById(id).map(c -> {
            if (updates.containsKey("status")) c.setStatus((String) updates.get("status"));
            return ResponseEntity.ok(completionRepository.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }
}

