package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "co2_logs")
public class CO2Log {

    @Id
    private String id;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    private String category;

    @JsonProperty("sub_category")
    @Column(name = "sub_category")
    private String subCategory;

    @JsonProperty("transport_mode")
    @Column(name = "transport_mode")
    private String transportMode;

    private Double km;

    @JsonProperty("food_type")
    @Column(name = "food_type")
    private String foodType;

    private Integer meals;

    @JsonProperty("electricity_hours")
    @Column(name = "electricity_hours")
    private Double electricityHours;

    @JsonProperty("waste_action")
    @Column(name = "waste_action")
    private String wasteAction;

    @Column(columnDefinition = "TEXT")
    private String metadata;

    @JsonProperty("co2_kg")
    @Column(name = "co2_kg")
    private Double co2Kg = 0.0;

    @JsonProperty("points_earned")
    @Column(name = "points_earned")
    private Integer pointsEarned = 0;

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public CO2Log() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getSubCategory() { return subCategory; }
    public void setSubCategory(String subCategory) {
        this.subCategory = subCategory;
        if ("transport".equals(this.category) && this.transportMode == null) {
            this.transportMode = subCategory;
        }
    }

    public String getTransportMode() { return transportMode; }
    public void setTransportMode(String transportMode) { this.transportMode = transportMode; }

    public Double getKm() { return km; }
    public void setKm(Double km) { this.km = km; }

    public String getFoodType() { return foodType; }
    public void setFoodType(String foodType) { this.foodType = foodType; }

    public Integer getMeals() { return meals; }
    public void setMeals(Integer meals) { this.meals = meals; }

    public Double getElectricityHours() { return electricityHours; }
    public void setElectricityHours(Double electricityHours) { this.electricityHours = electricityHours; }

    public String getWasteAction() { return wasteAction; }
    public void setWasteAction(String wasteAction) { this.wasteAction = wasteAction; }

    public String getMetadata() { return metadata; }
    public void setMetadata(Object rawMeta) {
        if (rawMeta == null) {
            this.metadata = null;
            return;
        }
        if (rawMeta instanceof Map<?, ?> map) {
            if (map.get("transportMode") != null && this.transportMode == null) {
                this.transportMode = String.valueOf(map.get("transportMode"));
            }
            if (map.get("km") instanceof Number n && this.km == null) {
                this.km = n.doubleValue();
            }
            if (map.get("electricityHours") instanceof Number n && this.electricityHours == null) {
                this.electricityHours = n.doubleValue();
            }
            try {
                this.metadata = new ObjectMapper().writeValueAsString(map);
            } catch (Exception e) {
                this.metadata = String.valueOf(map);
            }
        } else {
            this.metadata = String.valueOf(rawMeta);
        }
    }

    public Double getCo2Kg() { return co2Kg; }
    public void setCo2Kg(Double co2Kg) { this.co2Kg = co2Kg; }

    public Integer getPointsEarned() { return pointsEarned; }
    public void setPointsEarned(Integer pointsEarned) { this.pointsEarned = pointsEarned; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

