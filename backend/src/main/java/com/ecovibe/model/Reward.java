package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "rewards")
public class Reward {

    @Id
    private String id;

    private String title;
    private String description;

    @JsonProperty("points_cost")
    @Column(name = "points_cost")
    private Integer pointsCost = 50;

    private String vendor;
    private String icon = "gift";
    private Boolean active = true;

    public Reward() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
    }

    public Reward(String title, String description, Integer pointsCost, String vendor, String icon, Boolean active) {
        this();
        this.title = title;
        this.description = description;
        this.pointsCost = pointsCost;
        this.vendor = vendor;
        this.icon = icon;
        this.active = active;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Integer getPointsCost() { return pointsCost; }
    public void setPointsCost(Integer pointsCost) { this.pointsCost = pointsCost; }

    public String getVendor() { return vendor; }
    public void setVendor(String vendor) { this.vendor = vendor; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}

