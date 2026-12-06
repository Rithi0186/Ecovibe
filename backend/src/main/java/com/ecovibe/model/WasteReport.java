package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "waste_reports")
public class WasteReport {

    @Id
    private String id;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    private String type; // waste, maintenance, wifi, lab
    private String location;
    private String equipment;

    @Column(columnDefinition = "TEXT")
    private String description;

    @JsonProperty("photo_url")
    @Column(name = "photo_url", columnDefinition = "LONGTEXT")
    private String photoUrl;

    private String status = "pending"; // pending, resolved, investigation

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public WasteReport() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getEquipment() { return equipment; }
    public void setEquipment(String equipment) { this.equipment = equipment; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

