package com.ecovibe.repository;

import com.ecovibe.model.SwapRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SwapRequestRepository extends JpaRepository<SwapRequest, String> {
    List<SwapRequest> findByListingId(String listingId);
    List<SwapRequest> findByBuyerId(String buyerId);
    List<SwapRequest> findBySellerId(String sellerId);
    List<SwapRequest> findByListingIdAndStatus(String listingId, String status);
}

