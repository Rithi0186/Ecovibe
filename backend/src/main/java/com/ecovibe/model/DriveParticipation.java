package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "drive_participations")
public class DriveParticipation {

    @Id
    private String id;

    @JsonProperty("drive_id")
    @Column(name = "drive_id")
    private String driveId;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    private String status = "registered"; // registered, attended

    @JsonProperty("joined_at")
    @Column(name = "joined_at")
    private String joinedAt;

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public DriveParticipation() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
        if (this.joinedAt == null) this.joinedAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getDriveId() { return driveId; }
    public void setDriveId(String driveId) { this.driveId = driveId; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getJoinedAt() { return joinedAt; }
    public void setJoinedAt(String joinedAt) { this.joinedAt = joinedAt; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

