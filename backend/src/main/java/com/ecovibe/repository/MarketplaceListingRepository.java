package com.ecovibe.repository;

import com.ecovibe.model.MarketplaceListing;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MarketplaceListingRepository extends JpaRepository<MarketplaceListing, String> {
    List<MarketplaceListing> findByStatus(String status);
    List<MarketplaceListing> findByTypeAndStatus(String type, String status);
    List<MarketplaceListing> findByUserId(String userId);
}

