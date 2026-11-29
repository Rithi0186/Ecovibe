package com.ecovibe.model;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "challenges")
public class Challenge {

    @Id
    private String id;

    private String title;
    private String description;
    private String frequency; // daily, weekly
    private Integer points = 10;
    private String icon = "trophy";
    private Boolean active = true;

    public Challenge() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
    }

    public Challenge(String title, String description, String frequency, Integer points, String icon, Boolean active) {
        this();
        this.title = title;
        this.description = description;
        this.frequency = frequency;
        this.points = points;
        this.icon = icon;
        this.active = active;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }

    public Integer getPoints() { return points; }
    public void setPoints(Integer points) { this.points = points; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}

