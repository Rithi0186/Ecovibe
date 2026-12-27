package com.ecovibe.security;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@Service
public class ProfileAuthorizationService {

    public static class HttpAccessException extends RuntimeException {
        private final HttpStatus status;

        public HttpAccessException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }

        public HttpStatus getStatus() {
            return status;
        }
    }

    @RestControllerAdvice
    public static class AccessExceptionHandler {
        @ExceptionHandler(HttpAccessException.class)
        public ResponseEntity<Map<String, String>> handleAccessException(HttpAccessException ex) {
            return ResponseEntity.status(ex.getStatus()).body(Map.of("error", ex.getMessage()));
        }
    }

    private final SupabaseJwtVerifier jwtVerifier;
    private final ProfileRepository profileRepository;

    public ProfileAuthorizationService(SupabaseJwtVerifier jwtVerifier, ProfileRepository profileRepository) {
        this.jwtVerifier = jwtVerifier;
        this.profileRepository = profileRepository;
    }

    public Profile requireAuthenticatedProfile(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new HttpAccessException(HttpStatus.UNAUTHORIZED, "Missing authorization token");
        }
        SupabaseJwtVerifier.SupabaseClaims claims;
        try {
            claims = jwtVerifier.verify(authHeader.substring(7).trim());
        } catch (SupabaseJwtVerifier.InvalidJwtException ex) {
            throw new HttpAccessException(HttpStatus.UNAUTHORIZED, ex.getMessage());
        }

        return profileRepository.findBySupabaseUserId(claims.sub())
                .or(() -> profileRepository.findById(claims.sub()))
                .orElseThrow(() -> new HttpAccessException(HttpStatus.UNAUTHORIZED, "Authenticated profile not found"));
    }

    public Profile requireAdmin(String authHeader) {
        Profile caller = requireAuthenticatedProfile(authHeader);
        if (!"admin".equalsIgnoreCase(caller.getRole())) {
            throw new HttpAccessException(HttpStatus.FORBIDDEN, "Admin privileges required");
        }
        return caller;
    }

    public Profile updateProfileAuthorized(String authHeader, String targetId, Map<String, Object> updates) {
        Profile caller = requireAuthenticatedProfile(authHeader);
        Profile target = profileRepository.findById(targetId)
                .orElseThrow(() -> new HttpAccessException(HttpStatus.NOT_FOUND, "Profile not found"));

        boolean isAdmin = "admin".equalsIgnoreCase(caller.getRole());
        boolean isSelf = caller.getId().equals(target.getId());
        if (!isAdmin && !isSelf) {
            throw new HttpAccessException(HttpStatus.FORBIDDEN, "You can only update your own profile");
        }

        if (updates != null && updates.containsKey("role")) {
            if (!isAdmin) {
                throw new HttpAccessException(HttpStatus.FORBIDDEN, "Only administrators can modify user roles");
            }
            Object rawRole = updates.get("role");
            String nextRole = rawRole == null ? "" : String.valueOf(rawRole).trim().toLowerCase();
            if (!"student".equals(nextRole) && !"admin".equals(nextRole)) {
                throw new HttpAccessException(HttpStatus.BAD_REQUEST, "Invalid role value");
            }
            target.setRole(nextRole);
        }

        if (updates != null) {
            if (updates.containsKey("name") && updates.get("name") != null) {
                target.setName(String.valueOf(updates.get("name")).trim());
            }
            if (updates.containsKey("department") && updates.get("department") != null) {
                target.setDepartment(String.valueOf(updates.get("department")).trim());
            }
            if (updates.containsKey("year") && updates.get("year") != null) {
                target.setYear(parseInt(updates.get("year"), target.getYear() != null ? target.getYear() : 1));
            }
            if (updates.containsKey("eco_points") || updates.containsKey("ecoPoints")) {
                Object val = updates.containsKey("eco_points") ? updates.get("eco_points") : updates.get("ecoPoints");
                if (val != null) {
                    target.setEcoPoints(parseInt(val, target.getEcoPoints() != null ? target.getEcoPoints() : 0));
                }
            }
            if (updates.containsKey("streak") && updates.get("streak") != null) {
                target.setStreak(parseInt(updates.get("streak"), target.getStreak() != null ? target.getStreak() : 0));
            }
            if (updates.containsKey("avatar_url") || updates.containsKey("avatarUrl")) {
                Object val = updates.containsKey("avatar_url") ? updates.get("avatar_url") : updates.get("avatarUrl");
                target.setAvatarUrl(val == null ? null : String.valueOf(val));
            }
        }

        return profileRepository.save(target);
    }

    private int parseInt(Object v, int fallback) {
        if (v instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(String.valueOf(v).trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
