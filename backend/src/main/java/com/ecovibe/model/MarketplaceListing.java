package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.Collection;
import java.util.UUID;

@Entity
@Table(name = "marketplace_listings")
public class MarketplaceListing {

    @Id
    private String id;

    @JsonProperty("user_id")
    @Column(name = "user_id")
    private String userId;

    @JsonProperty("student_id")
    @Column(name = "student_id")
    private String studentId;

    @JsonProperty("seller_roll_no")
    @Column(name = "seller_roll_no")
    private String sellerRollNo;

    @JsonProperty("seller_phone")
    @Column(name = "seller_phone")
    private String sellerPhone;

    @JsonProperty("pickup_point")
    @Column(name = "pickup_point")
    private String pickupPoint;

    private String type; // exchange, craft

    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String category;
    private String subcategory;

    @JsonProperty("condition")
    @Column(name = "item_condition")
    private String condition;

    @JsonProperty("price_type")
    @Column(name = "price_type")
    private String priceType; // swap, free, minimal, custom

    @JsonProperty("price_amount")
    @Column(name = "price_amount")
    private Double priceAmount = 0.0;

    @JsonProperty("pickup_point_id")
    @Column(name = "pickup_point_id")
    private String pickupPointId;

    @Column(columnDefinition = "LONGTEXT")
    private String images; // JSON or comma-separated URLs

    private String status = "active"; // active, sold, removed

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public MarketplaceListing() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }

    public String getSellerRollNo() { return sellerRollNo; }
    public void setSellerRollNo(String sellerRollNo) { this.sellerRollNo = sellerRollNo; }

    public String getSellerPhone() { return sellerPhone; }
    public void setSellerPhone(String sellerPhone) { this.sellerPhone = sellerPhone; }

    public String getPickupPoint() { return pickupPoint; }
    public void setPickupPoint(String pickupPoint) { this.pickupPoint = pickupPoint; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getSubcategory() { return subcategory; }
    public void setSubcategory(String subcategory) { this.subcategory = subcategory; }

    public String getCondition() { return condition; }
    public void setCondition(String condition) { this.condition = condition; }

    public String getPriceType() { return priceType; }
    public void setPriceType(String priceType) { this.priceType = priceType; }

    public Double getPriceAmount() { return priceAmount; }
    public void setPriceAmount(Double priceAmount) { this.priceAmount = priceAmount; }

    public String getPickupPointId() { return pickupPointId; }
    public void setPickupPointId(String pickupPointId) { this.pickupPointId = pickupPointId; }

    public String getImages() { return images; }
    public void setImages(Object rawImages) {
        if (rawImages == null) {
            this.images = null;
        } else if (rawImages instanceof Collection<?> col) {
            try {
                this.images = new ObjectMapper().writeValueAsString(col);
            } catch (Exception e) {
                this.images = String.valueOf(col);
            }
        } else {
            this.images = String.valueOf(rawImages);
        }
    }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

