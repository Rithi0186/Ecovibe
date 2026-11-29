package com.ecovibe.controller;

import com.ecovibe.model.CO2Log;
import com.ecovibe.repository.CO2LogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/co2-logs")
@CrossOrigin(origins = "*")
public class CO2LogController {

    private final CO2LogRepository co2LogRepository;

    public CO2LogController(CO2LogRepository co2LogRepository) {
        this.co2LogRepository = co2LogRepository;
    }

    @GetMapping
    public List<CO2Log> getLogs(@RequestParam(required = false) String user_id) {
        if (user_id != null && !user_id.isBlank()) {
            return co2LogRepository.findByUserId(user_id);
        }
        return co2LogRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<CO2Log> getLogById(@PathVariable String id) {
        return co2LogRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public CO2Log createLog(@RequestBody CO2Log log) {
        return co2LogRepository.save(log);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLog(@PathVariable String id) {
        if (co2LogRepository.existsById(id)) {
            co2LogRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }
}

