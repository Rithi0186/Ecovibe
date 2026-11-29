package com.ecovibe.controller;

import com.ecovibe.model.MarketplaceListing;
import com.ecovibe.repository.MarketplaceListingRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/marketplace-listings")
@CrossOrigin(origins = "*")
public class MarketplaceListingController {

    private final MarketplaceListingRepository listingRepository;

    public MarketplaceListingController(MarketplaceListingRepository listingRepository) {
        this.listingRepository = listingRepository;
    }

    @GetMapping
    public List<MarketplaceListing> getListings(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return listingRepository.findByUserId(user_id);
        }
        if (type != null && status != null) {
            return listingRepository.findByTypeAndStatus(type, status);
        }
        if (status != null) {
            return listingRepository.findByStatus(status);
        }
        return listingRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<MarketplaceListing> getById(@PathVariable String id) {
        return listingRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public MarketplaceListing createListing(@RequestBody MarketplaceListing listing) {
        return listingRepository.save(listing);
    }

    @PutMapping("/{id}")
    public ResponseEntity<MarketplaceListing> updateListing(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return listingRepository.findById(id).map(l -> {
            if (updates.containsKey("status")) l.setStatus((String) updates.get("status"));
            if (updates.containsKey("title")) l.setTitle((String) updates.get("title"));
            if (updates.containsKey("description")) l.setDescription((String) updates.get("description"));
            return ResponseEntity.ok(listingRepository.save(l));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteListing(@PathVariable String id) {
        if (listingRepository.existsById(id)) {
            listingRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}

