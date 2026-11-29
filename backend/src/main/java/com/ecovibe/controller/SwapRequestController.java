package com.ecovibe.controller;

import com.ecovibe.model.SwapRequest;
import com.ecovibe.repository.SwapRequestRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/swap-requests")
@CrossOrigin(origins = "*")
public class SwapRequestController {

    private final SwapRequestRepository swapRequestRepository;

    public SwapRequestController(SwapRequestRepository swapRequestRepository) {
        this.swapRequestRepository = swapRequestRepository;
    }

    @GetMapping
    public List<SwapRequest> getRequests(
            @RequestParam(required = false) String listing_id,
            @RequestParam(required = false) String buyer_id,
            @RequestParam(required = false) String seller_id,
            @RequestParam(required = false) String status) {
        if (listing_id != null && status != null) {
            return swapRequestRepository.findByListingIdAndStatus(listing_id, status);
        }
        if (listing_id != null) {
            return swapRequestRepository.findByListingId(listing_id);
        }
        if (buyer_id != null) {
            return swapRequestRepository.findByBuyerId(buyer_id);
        }
        if (seller_id != null) {
            return swapRequestRepository.findBySellerId(seller_id);
        }
        return swapRequestRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<SwapRequest> getById(@PathVariable String id) {
        return swapRequestRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public SwapRequest createRequest(@RequestBody SwapRequest request) {
        return swapRequestRepository.save(request);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SwapRequest> updateRequest(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return swapRequestRepository.findById(id).map(req -> {
            if (updates.containsKey("status")) req.setStatus((String) updates.get("status"));
            return ResponseEntity.ok(swapRequestRepository.save(req));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRequest(@PathVariable String id) {
        if (swapRequestRepository.existsById(id)) {
            swapRequestRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}

