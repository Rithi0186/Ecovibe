package com.ecovibe.controller;

import com.ecovibe.model.DriveParticipation;
import com.ecovibe.model.EcoDrive;
import com.ecovibe.repository.DriveParticipationRepository;
import com.ecovibe.repository.EcoDriveRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class EcoDriveController {

    private final EcoDriveRepository ecoDriveRepository;
    private final DriveParticipationRepository participationRepository;

    public EcoDriveController(EcoDriveRepository ecoDriveRepository, DriveParticipationRepository participationRepository) {
        this.ecoDriveRepository = ecoDriveRepository;
        this.participationRepository = participationRepository;
    }

    // Drives
    @GetMapping("/eco-drives")
    public List<EcoDrive> getAllDrives() {
        return ecoDriveRepository.findAll();
    }

    @PostMapping("/eco-drives")
    public EcoDrive createDrive(@RequestBody EcoDrive drive) {
        return ecoDriveRepository.save(drive);
    }

    @DeleteMapping("/eco-drives/{id}")
    public ResponseEntity<Void> deleteDrive(@PathVariable String id) {
        if (ecoDriveRepository.existsById(id)) {
            ecoDriveRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // Participations
    @GetMapping("/drive-participations")
    public List<DriveParticipation> getParticipations(
            @RequestParam(required = false) String user_id,
            @RequestParam(required = false) String drive_id) {
        if (user_id != null && !user_id.isBlank()) {
            return participationRepository.findByUserId(user_id);
        }
        if (drive_id != null && !drive_id.isBlank()) {
            return participationRepository.findByDriveId(drive_id);
        }
        return participationRepository.findAll();
    }

    @PostMapping("/drive-participations")
    public DriveParticipation joinDrive(@RequestBody DriveParticipation participation) {
        return participationRepository.findByDriveIdAndUserId(participation.getDriveId(), participation.getUserId())
                .orElseGet(() -> participationRepository.save(participation));
    }
}

