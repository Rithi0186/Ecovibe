package com.ecovibe.controller;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import com.ecovibe.util.PasswordUtil;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final ProfileRepository profileRepository;

    public AuthController(ProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, Object> body) {
        String studentId = stringVal(body.get("student_id")).trim();
        String name = stringVal(body.get("name")).trim();
        String email = stringVal(body.get("email")).trim().toLowerCase();
        String department = stringVal(body.get("department")).trim();
        String password = stringVal(body.get("password"));
        int year = parseInt(body.get("year"), 1);

        if (studentId.isEmpty() || name.isEmpty() || email.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Roll number, name, email, and password are required"));
        }
        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters"));
        }
        if (profileRepository.findByStudentIdIgnoreCase(studentId).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "An account with this roll number already exists"));
        }
        if (profileRepository.findByContactEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "An account with this email already exists"));
        }

        String normalizedId = "student-" + studentId.toLowerCase().replaceAll("[^a-z0-9]", "");
        if (profileRepository.existsById(normalizedId)) {
            normalizedId = normalizedId + "-" + UUID.randomUUID().toString().substring(0, 6);
        }

        Profile profile = new Profile();
        profile.setId(normalizedId);
        profile.setStudentId(studentId);
        profile.setName(name);
        profile.setContactEmail(email);
        profile.setDepartment(department.isEmpty() ? "Environmental Science" : department);
        profile.setYear(year);
        profile.setEcoPoints(10);
        profile.setStreak(1);
        profile.setRole("student");
        profile.setPasswordHash(PasswordUtil.hash(password));

        Profile saved = profileRepository.save(profile);
        return ResponseEntity.status(HttpStatus.CREATED).body(buildAuthPayload(saved));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, Object> body) {
        String rawIdentifier = stringVal(body.get("identifier")).trim();
        if (rawIdentifier.isEmpty()) {
            rawIdentifier = stringVal(body.get("student_id")).trim();
        }
        final String identifier = rawIdentifier;
        String password = stringVal(body.get("password"));
        String mode = stringVal(body.get("mode")).trim().toLowerCase();

        if (identifier.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please enter both your ID/email and password"));
        }

        Optional<Profile> found = profileRepository.findByStudentIdIgnoreCase(identifier)
                .or(() -> profileRepository.findByContactEmailIgnoreCase(identifier));

        // Support legacy admin alias "Mcet" resolving to seeded admin-001
        if (found.isEmpty() && "admin".equals(mode) && "mcet".equalsIgnoreCase(identifier)) {
            found = profileRepository.findById("admin-001");
        }

        if (found.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"));
        }

        Profile profile = found.get();
        if ("admin".equals(mode) && !"admin".equalsIgnoreCase(profile.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "This account does not have admin privileges"));
        }

        if (!PasswordUtil.matches(password, profile.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"));
        }

        return ResponseEntity.ok(buildAuthPayload(profile));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@RequestParam("user_id") String userId) {
        return profileRepository.findById(userId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, Object> body) {
        String studentId = stringVal(body.get("student_id")).trim();
        String email = stringVal(body.get("email")).trim().toLowerCase();
        String newPassword = stringVal(body.get("new_password"));

        if (studentId.isEmpty() || email.isEmpty() || newPassword.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Roll number, registered email, and new password are required"));
        }
        if (newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password must be at least 6 characters"));
        }

        Optional<Profile> found = profileRepository.findByStudentIdIgnoreCase(studentId);
        if (found.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "No student account found with that roll number"));
        }

        Profile profile = found.get();
        String storedEmail = profile.getContactEmail() == null ? "" : profile.getContactEmail().trim().toLowerCase();
        if (!storedEmail.equals(email)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Email does not match the registered roll number"));
        }

        profile.setPasswordHash(PasswordUtil.hash(newPassword));
        profileRepository.save(profile);
        return ResponseEntity.ok(Map.of("message", "Password updated. You can now sign in with your new password."));
    }

    private Map<String, Object> buildAuthPayload(Profile profile) {
        Map<String, Object> user = new HashMap<>();
        user.put("id", profile.getId());
        user.put("email", profile.getContactEmail());
        user.put("name", profile.getName());
        user.put("role", profile.getRole());

        Map<String, Object> res = new HashMap<>();
        res.put("token", UUID.randomUUID().toString());
        res.put("user", user);
        res.put("profile", profile);
        return res;
    }

    private String stringVal(Object v) {
        return v == null ? "" : String.valueOf(v);
    }

    private int parseInt(Object v, int fallback) {
        if (v instanceof Number n) return n.intValue();
        try {
            return v == null ? fallback : Integer.parseInt(String.valueOf(v));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
