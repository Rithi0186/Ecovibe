package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "challenge_completions")
public class ChallengeCompletion {

    @Id
    private String id;

    @JsonProperty("challenge_id")
    @Column(name = "challenge_id")
    private String challengeId;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    @JsonProperty("proof_url")
    @Column(name = "proof_url", columnDefinition = "TEXT")
    private String proofUrl;

    private String status = "pending"; // pending, approved, rejected

    @JsonProperty("completed_date")
    @Column(name = "completed_date")
    private String completedDate;

    @JsonProperty("completed_at")
    @Column(name = "completed_at")
    private String completedAt;

    public ChallengeCompletion() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.completedDate == null) this.completedDate = LocalDate.now().toString();
        if (this.completedAt == null) this.completedAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getChallengeId() { return challengeId; }
    public void setChallengeId(String challengeId) { this.challengeId = challengeId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getProofUrl() { return proofUrl; }
    public void setProofUrl(String proofUrl) { this.proofUrl = proofUrl; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCompletedDate() { return completedDate; }
    public void setCompletedDate(String completedDate) { this.completedDate = completedDate; }

    public String getCompletedAt() { return completedAt; }
    public void setCompletedAt(String completedAt) { this.completedAt = completedAt; }
}

