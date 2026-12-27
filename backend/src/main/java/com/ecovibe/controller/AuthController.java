package com.ecovibe.controller;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import com.ecovibe.security.SupabaseJwtVerifier;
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
    private final SupabaseJwtVerifier supabaseJwtVerifier;

    public AuthController(ProfileRepository profileRepository, SupabaseJwtVerifier supabaseJwtVerifier) {
        this.profileRepository = profileRepository;
        this.supabaseJwtVerifier = supabaseJwtVerifier;
    }

    @GetMapping("/check-student-id")
    public ResponseEntity<?> checkStudentId(@RequestParam("student_id") String studentId) {
        String clean = stringVal(studentId).trim();
        if (clean.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("available", false, "error", "Roll number is required"));
        }
        boolean exists = profileRepository.findByStudentIdIgnoreCase(clean).isPresent();
        return ResponseEntity.ok(Map.of("available", !exists));
    }

    @PostMapping("/supabase-profile")
    public ResponseEntity<?> registerSupabaseProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, Object> body) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Missing Supabase authorization token"));
        }

        SupabaseJwtVerifier.VerifiedSupabaseUser verifiedUser;
        try {
            verifiedUser = supabaseJwtVerifier.verifyConfirmedUser(authHeader.substring(7).trim());
        } catch (SupabaseJwtVerifier.InvalidJwtException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ex.getMessage()));
        } catch (SupabaseJwtVerifier.UnconfirmedEmailException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", ex.getMessage()));
        }

        // Identity comes strictly from the verified Supabase JWT + /auth/v1/user, never from request body.
        String supabaseUserId = verifiedUser.sub();
        Optional<Profile> existing = profileRepository.findBySupabaseUserId(supabaseUserId)
                .or(() -> profileRepository.findById(supabaseUserId));
        if (existing.isPresent()) {
            Profile existingProfile = existing.get();
            if (existingProfile.getSupabaseUserId() == null || existingProfile.getSupabaseUserId().isBlank()) {
                existingProfile.setSupabaseUserId(supabaseUserId);
                existingProfile = profileRepository.save(existingProfile);
            }
            return ResponseEntity.ok(buildAuthPayload(existingProfile));
        }

        Map<String, Object> safeBody = body == null ? Map.of() : body;
        Map<String, Object> metadata = verifiedUser.userMetadata();

        String studentId = firstNonBlank(
                stringVal(safeBody.get("student_id")),
                stringVal(metadata.get("student_id"))).trim();
        String name = firstNonBlank(
                stringVal(safeBody.get("name")),
                stringVal(metadata.get("name"))).trim();
        String department = firstNonBlank(
                stringVal(safeBody.get("department")),
                stringVal(metadata.get("department"))).trim();
        int year = parseInt(
                safeBody.get("year") != null ? safeBody.get("year") : metadata.get("year"),
                1);
        String verifiedEmail = verifiedUser.email().trim().toLowerCase();

        if (studentId.isEmpty() || name.isEmpty() || verifiedEmail.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Roll number, name, and verified email are required"));
        }

        if (profileRepository.findByStudentIdIgnoreCase(studentId).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "An account with this roll number already exists"));
        }
        if (profileRepository.findByContactEmailIgnoreCase(verifiedEmail).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "An account with this email already exists"));
        }

        Profile profile = new Profile();
        profile.setId(supabaseUserId);
        profile.setSupabaseUserId(supabaseUserId);
        profile.setStudentId(studentId);
        profile.setName(name);
        profile.setContactEmail(verifiedEmail);
        profile.setDepartment(department.isEmpty() ? "Environmental Science" : department);
        profile.setYear(year);
        profile.setEcoPoints(10);
        profile.setStreak(1);
        profile.setRole("student");
        profile.setPasswordHash(null);

        Profile saved = profileRepository.save(profile);
        return ResponseEntity.status(HttpStatus.CREATED).body(buildAuthPayload(saved));
    }

    @PostMapping("/resolve-identifier")
    public ResponseEntity<?> resolveIdentifier(@RequestBody Map<String, Object> body) {
        String identifier = stringVal(body.get("identifier")).trim();
        String mode = stringVal(body.get("mode")).trim().toLowerCase();
        if (identifier.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please enter your ID or email"));
        }
        if (identifier.contains("@")) {
            return ResponseEntity.ok(Map.of("email", identifier.toLowerCase()));
        }

        Optional<Profile> found = profileRepository.findByStudentIdIgnoreCase(identifier);
        if (found.isEmpty() && "admin".equals(mode) && "mcet".equalsIgnoreCase(identifier)) {
            found = profileRepository.findById("admin-001");
        }
        if (found.isEmpty() || found.get().getContactEmail() == null || found.get().getContactEmail().isBlank()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Invalid credentials"));
        }
        return ResponseEntity.ok(Map.of("email", found.get().getContactEmail().trim().toLowerCase()));
    }

    @PostMapping("/supabase-login")
    public ResponseEntity<?> supabaseLogin(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody(required = false) Map<String, Object> body) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Missing Supabase authorization token"));
        }

        SupabaseJwtVerifier.VerifiedSupabaseUser verifiedUser;
        try {
            verifiedUser = supabaseJwtVerifier.verifyConfirmedUser(authHeader.substring(7).trim());
        } catch (SupabaseJwtVerifier.InvalidJwtException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", ex.getMessage()));
        } catch (SupabaseJwtVerifier.UnconfirmedEmailException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", ex.getMessage()));
        }

        String supabaseUserId = verifiedUser.sub();
        String verifiedEmail = verifiedUser.email().trim().toLowerCase();
        String mode = body == null ? "student" : stringVal(body.get("mode")).trim().toLowerCase();

        Optional<Profile> resolved = profileRepository.findBySupabaseUserId(supabaseUserId);

        if (resolved.isEmpty()) {
            Optional<Profile> byPrimaryId = profileRepository.findById(supabaseUserId);
            if (byPrimaryId.isPresent()) {
                Profile p = byPrimaryId.get();
                if (p.getSupabaseUserId() == null || p.getSupabaseUserId().isBlank()) {
                    p.setSupabaseUserId(supabaseUserId);
                    p = profileRepository.save(p);
                }
                resolved = Optional.of(p);
            }
        }

        // Verified legacy account linking: only after authoritative /auth/v1/user confirms email_confirmed_at
        // and the legacy MySQL profile has not yet been linked to any Supabase Auth user.
        if (resolved.isEmpty() && !verifiedEmail.isEmpty()) {
            Optional<Profile> byEmail = profileRepository.findByContactEmailIgnoreCase(verifiedEmail);
            if (byEmail.isPresent()) {
                Profile legacy = byEmail.get();
                String existingLink = legacy.getSupabaseUserId();
                if (existingLink != null && !existingLink.isBlank() && !existingLink.equals(supabaseUserId)) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(Map.of("error", "This account is already linked to a different authentication identity"));
                }
                legacy.setSupabaseUserId(supabaseUserId);
                resolved = Optional.of(profileRepository.save(legacy));
            }
        }

        if (resolved.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "No EcoVibe profile found for this account. Please sign up first."));
        }

        Profile profile = resolved.get();
        if ("admin".equals(mode) && !"admin".equalsIgnoreCase(profile.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "This account does not have admin privileges"));
        }

        return ResponseEntity.ok(buildAuthPayload(profile));
    }

    @PostMapping("/legacy-verify")
    public ResponseEntity<?> legacyVerify(@RequestBody Map<String, Object> body) {
        String identifier = stringVal(body.get("identifier")).trim();
        String password = stringVal(body.get("password"));
        String mode = stringVal(body.get("mode")).trim().toLowerCase();

        if (identifier.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("eligible", false, "error", "Credentials are required"));
        }

        Optional<Profile> found = profileRepository.findByStudentIdIgnoreCase(identifier)
                .or(() -> profileRepository.findByContactEmailIgnoreCase(identifier));
        if (found.isEmpty() && "admin".equals(mode) && "mcet".equalsIgnoreCase(identifier)) {
            found = profileRepository.findById("admin-001");
        }
        if (found.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("eligible", false, "error", "Invalid credentials"));
        }

        Profile profile = found.get();
        if (profile.getSupabaseUserId() != null && !profile.getSupabaseUserId().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("eligible", false, "already_linked", true, "error", "Invalid credentials"));
        }
        if (profile.getPasswordHash() == null || !PasswordUtil.matches(password, profile.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("eligible", false, "error", "Invalid credentials"));
        }
        if ("admin".equals(mode) && !"admin".equalsIgnoreCase(profile.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("eligible", false, "error", "This account does not have admin privileges"));
        }

        String email = profile.getContactEmail() == null ? "" : profile.getContactEmail().trim().toLowerCase();
        boolean isPlaceholder = email.endsWith(".campus");
        if (isPlaceholder) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "eligible", false,
                    "is_placeholder_email", true,
                    "email", email,
                    "error", "Legacy account (" + email + ") must be created and confirmed in Supabase Auth first."
            ));
        }

        Map<String, Object> res = new HashMap<>();
        res.put("eligible", true);
        res.put("email", email);
        res.put("is_placeholder_email", false);
        res.put("student_id", profile.getStudentId());
        res.put("name", profile.getName());
        res.put("department", profile.getDepartment());
        res.put("year", profile.getYear());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "error", "Legacy signup has been retired. Please register through Supabase Auth."
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "error", "Legacy password login has been retired. Please sign in through Supabase Auth."
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Missing Supabase authorization token"));
        }
        SupabaseJwtVerifier.SupabaseClaims claims;
        try {
            claims = supabaseJwtVerifier.verify(authHeader.substring(7).trim());
        } catch (SupabaseJwtVerifier.InvalidJwtException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", ex.getMessage()));
        }

        return profileRepository.findBySupabaseUserId(claims.sub())
                .or(() -> profileRepository.findById(claims.sub()))
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody(required = false) Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "error", "Legacy password reset has been retired. Please use Supabase email password recovery."
        ));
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

    private String firstNonBlank(String primary, String fallback) {
        return (primary != null && !primary.isBlank()) ? primary : (fallback == null ? "" : fallback);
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
