package com.ecovibe.controller;

import com.ecovibe.model.WasteReport;
import com.ecovibe.repository.WasteReportRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/waste-reports")
@CrossOrigin(origins = "*")
public class WasteReportController {

    private final WasteReportRepository wasteReportRepository;

    public WasteReportController(WasteReportRepository wasteReportRepository) {
        this.wasteReportRepository = wasteReportRepository;
    }

    @GetMapping
    public List<WasteReport> getAllReports(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return wasteReportRepository.findByUserId(user_id);
        }
        return wasteReportRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<WasteReport> getById(@PathVariable String id) {
        return wasteReportRepository.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public WasteReport createReport(@RequestBody WasteReport report) {
        return wasteReportRepository.save(report);
    }

    @PutMapping("/{id}")
    public ResponseEntity<WasteReport> updateReport(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return wasteReportRepository.findById(id).map(r -> {
            if (updates.containsKey("status")) r.setStatus((String) updates.get("status"));
            return ResponseEntity.ok(wasteReportRepository.save(r));
        }).orElse(ResponseEntity.notFound().build());
    }
}

