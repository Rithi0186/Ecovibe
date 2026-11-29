package com.ecovibe.controller;

import com.ecovibe.model.CampusPoint;
import com.ecovibe.repository.CampusPointRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/campus-points")
@CrossOrigin(origins = "*")
public class CampusPointController {

    private final CampusPointRepository campusPointRepository;

    public CampusPointController(CampusPointRepository campusPointRepository) {
        this.campusPointRepository = campusPointRepository;
    }

    @GetMapping
    public List<CampusPoint> getAll() {
        return campusPointRepository.findAll();
    }

    @PostMapping
    public CampusPoint create(@RequestBody CampusPoint point) {
        return campusPointRepository.save(point);
    }
}

