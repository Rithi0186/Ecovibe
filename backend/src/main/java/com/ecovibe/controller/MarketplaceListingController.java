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
            applyUpdates(l, updates);
            return ResponseEntity.ok(listingRepository.save(l));
        }).orElse(ResponseEntity.notFound().build());
    }

    public static void applyUpdates(MarketplaceListing l, Map<String, Object> updates) {
        if (updates.containsKey("status")) l.setStatus((String) updates.get("status"));
        if (updates.containsKey("type")) l.setType((String) updates.get("type"));
        if (updates.containsKey("title")) l.setTitle((String) updates.get("title"));
        if (updates.containsKey("description")) l.setDescription((String) updates.get("description"));
        if (updates.containsKey("category")) l.setCategory((String) updates.get("category"));
        if (updates.containsKey("subcategory")) l.setSubcategory((String) updates.get("subcategory"));
        if (updates.containsKey("condition")) l.setCondition((String) updates.get("condition"));
        if (updates.containsKey("price_type") || updates.containsKey("priceType")) {
            Object val = updates.containsKey("price_type") ? updates.get("price_type") : updates.get("priceType");
            l.setPriceType(val != null ? String.valueOf(val) : null);
        }
        if (updates.containsKey("price_amount") || updates.containsKey("priceAmount")) {
            Object val = updates.containsKey("price_amount") ? updates.get("price_amount") : updates.get("priceAmount");
            if (val instanceof Number n) l.setPriceAmount(n.doubleValue());
            else if (val != null) l.setPriceAmount(Double.parseDouble(String.valueOf(val)));
        }
        if (updates.containsKey("seller_roll_no") || updates.containsKey("sellerRollNo")) {
            Object val = updates.containsKey("seller_roll_no") ? updates.get("seller_roll_no") : updates.get("sellerRollNo");
            l.setSellerRollNo(val != null ? String.valueOf(val) : null);
        }
        if (updates.containsKey("seller_phone") || updates.containsKey("sellerPhone")) {
            Object val = updates.containsKey("seller_phone") ? updates.get("seller_phone") : updates.get("sellerPhone");
            l.setSellerPhone(val != null ? String.valueOf(val) : null);
        }
        if (updates.containsKey("pickup_point") || updates.containsKey("pickupPoint")) {
            Object val = updates.containsKey("pickup_point") ? updates.get("pickup_point") : updates.get("pickupPoint");
            l.setPickupPoint(val != null ? String.valueOf(val) : null);
        }
        if (updates.containsKey("images")) {
            l.setImages(updates.get("images"));
        }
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

