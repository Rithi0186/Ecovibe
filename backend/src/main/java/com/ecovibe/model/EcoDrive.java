package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "eco_drives")
public class EcoDrive {

    @Id
    private String id;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String date;
    private String location;
    private String organizer;
    private String category;
    private String type;
    private String code;
    private Integer points = 50;
    private String status = "upcoming"; // upcoming, ongoing, completed

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public EcoDrive() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public EcoDrive(String title, String description, String date, String location, String organizer, String category, Integer points, String status, String code) {
        this();
        this.title = title;
        this.description = description;
        this.date = date;
        this.location = location;
        this.organizer = organizer;
        this.category = category;
        this.type = category;
        this.points = points;
        this.status = status;
        this.code = code;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getOrganizer() { return organizer; }
    public void setOrganizer(String organizer) { this.organizer = organizer; }

    public String getCategory() { return category; }
    public void setCategory(String category) {
        this.category = category;
        if (this.type == null) this.type = category;
    }

    public String getType() { return type != null ? type : category; }
    public void setType(String type) {
        this.type = type;
        if (this.category == null) this.category = type;
    }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Integer getPoints() { return points; }
    public void setPoints(Integer points) { this.points = points; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

