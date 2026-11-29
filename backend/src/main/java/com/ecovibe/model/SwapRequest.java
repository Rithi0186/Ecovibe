package com.ecovibe.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "swap_requests")
public class SwapRequest {

    @Id
    private String id;

    @JsonProperty("listing_id")
    @Column(name = "listing_id")
    private String listingId;

    @JsonProperty("buyer_id")
    @Column(name = "buyer_id")
    private String buyerId;

    @JsonProperty("seller_id")
    @Column(name = "seller_id")
    private String sellerId;

    private String status = "pending"; // pending, accepted, rejected, completed

    @Column(columnDefinition = "TEXT")
    private String message;

    @JsonProperty("created_at")
    @Column(name = "created_at")
    private String createdAt;

    public SwapRequest() {
        if (this.id == null) this.id = UUID.randomUUID().toString();
        if (this.createdAt == null) this.createdAt = Instant.now().toString();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getListingId() { return listingId; }
    public void setListingId(String listingId) { this.listingId = listingId; }

    public String getBuyerId() { return buyerId; }
    public void setBuyerId(String buyerId) { this.buyerId = buyerId; }

    public String getSellerId() { return sellerId; }
    public void setSellerId(String sellerId) { this.sellerId = sellerId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}

