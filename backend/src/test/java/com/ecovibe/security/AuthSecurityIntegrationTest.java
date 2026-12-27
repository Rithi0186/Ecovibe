package com.ecovibe.security;

import com.ecovibe.model.Profile;
import com.ecovibe.repository.ProfileRepository;
import com.ecovibe.util.PasswordUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:ecovibesectest;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driverClassName=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private SupabaseJwtVerifier supabaseJwtVerifier;

    private static final String ADMIN_SUB = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    private static final String LEGACY_STUDENT_SUB = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
    private static final String NEW_STUDENT_SUB = "cccccccc-cccc-cccc-cccc-cccccccccccc";
    private static final String UNCONFIRMED_SUB = "dddddddd-dddd-dddd-dddd-dddddddddddd";

    @BeforeEach
    void setUp() {
        profileRepository.deleteAll();

        Profile admin = new Profile();
        admin.setId("admin-001");
        admin.setStudentId("ADMIN");
        admin.setName("Campus Admin");
        admin.setContactEmail("admin@ecovibe.campus");
        admin.setDepartment("Sustainability Office");
        admin.setYear(4);
        admin.setEcoPoints(500);
        admin.setStreak(10);
        admin.setRole("admin");
        admin.setPasswordHash(PasswordUtil.hash("123456"));
        admin.setSupabaseUserId(ADMIN_SUB);
        profileRepository.save(admin);

        Profile legacyStudent = new Profile();
        legacyStudent.setId("student-727624bea021");
        legacyStudent.setStudentId("727624bea021");
        legacyStudent.setName("Rithika SS");
        legacyStudent.setContactEmail("rithika0182006@gmail.com");
        legacyStudent.setDepartment("Computer Science");
        legacyStudent.setYear(3);
        legacyStudent.setEcoPoints(80);
        legacyStudent.setStreak(2);
        legacyStudent.setRole("student");
        legacyStudent.setPasswordHash(PasswordUtil.hash("legacyPass1"));
        legacyStudent.setSupabaseUserId(null);
        profileRepository.save(legacyStudent);

        when(supabaseJwtVerifier.verify("admin-jwt")).thenReturn(
                new SupabaseJwtVerifier.SupabaseClaims(ADMIN_SUB, "admin@ecovibe.campus", Map.of()));
        when(supabaseJwtVerifier.verifyConfirmedUser("admin-jwt")).thenReturn(
                new SupabaseJwtVerifier.VerifiedSupabaseUser(ADMIN_SUB, "admin@ecovibe.campus", Map.of(), "2026-12-26T10:00:00Z"));

        when(supabaseJwtVerifier.verify("legacy-student-jwt")).thenReturn(
                new SupabaseJwtVerifier.SupabaseClaims(LEGACY_STUDENT_SUB, "rithika0182006@gmail.com", Map.of()));
        when(supabaseJwtVerifier.verifyConfirmedUser("legacy-student-jwt")).thenReturn(
                new SupabaseJwtVerifier.VerifiedSupabaseUser(LEGACY_STUDENT_SUB, "rithika0182006@gmail.com", Map.of(), "2026-12-26T10:00:00Z"));

        when(supabaseJwtVerifier.verify("new-student-jwt")).thenReturn(
                new SupabaseJwtVerifier.SupabaseClaims(NEW_STUDENT_SUB, "newstudent@campus.edu", Map.of(
                        "student_id", "727624bea999",
                        "name", "New Student",
                        "department", "Computer Science",
                        "year", 2
                )));
        when(supabaseJwtVerifier.verifyConfirmedUser("new-student-jwt")).thenReturn(
                new SupabaseJwtVerifier.VerifiedSupabaseUser(NEW_STUDENT_SUB, "newstudent@campus.edu", Map.of(
                        "student_id", "727624bea999",
                        "name", "New Student",
                        "department", "Computer Science",
                        "year", 2
                ), "2026-12-26T10:00:00Z"));

        when(supabaseJwtVerifier.verifyConfirmedUser("unconfirmed-jwt")).thenThrow(
                new SupabaseJwtVerifier.UnconfirmedEmailException("Please verify your email address before signing in."));

        when(supabaseJwtVerifier.verify("expired-jwt")).thenThrow(
                new SupabaseJwtVerifier.InvalidJwtException("JWT has expired"));
        when(supabaseJwtVerifier.verifyConfirmedUser("expired-jwt")).thenThrow(
                new SupabaseJwtVerifier.InvalidJwtException("JWT has expired"));

        when(supabaseJwtVerifier.verifyConfirmedUser("mismatched-jwt")).thenThrow(
                new SupabaseJwtVerifier.InvalidJwtException("Authenticated Supabase user ID does not match JWT subject"));
    }

    @Test
    void retiresLegacyAuthAndPasswordResetEndpoints() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"ADMIN\",\"password\":\"123456\"}"))
                .andExpect(status().isGone());

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student_id\":\"S1\",\"name\":\"S\",\"email\":\"s@x.com\",\"password\":\"123456\"}"))
                .andExpect(status().isGone());

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student_id\":\"727624bea021\",\"email\":\"rithika0182006@gmail.com\",\"new_password\":\"hacked\"}"))
                .andExpect(status().isGone());
    }

    @Test
    void rejectsUnconfirmedAndMismatchedAndExpiredUsersOnLoginAndSignup() throws Exception {
        mockMvc.perform(post("/api/auth/supabase-login")
                        .header("Authorization", "Bearer unconfirmed-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"student\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/supabase-profile")
                        .header("Authorization", "Bearer unconfirmed-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student_id\":\"S999\",\"name\":\"Unconfirmed\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/supabase-login")
                        .header("Authorization", "Bearer mismatched-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"student\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/supabase-login")
                        .header("Authorization", "Bearer expired-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"student\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void signupLoginSessionRestorationAndLegacyMigrationPreserveIdsAndHashes() throws Exception {
        String originalHash = profileRepository.findById("student-727624bea021").orElseThrow().getPasswordHash();

        // 1. Legacy verify succeeds for matching legacy password without changing hash or creating session
        mockMvc.perform(post("/api/auth/legacy-verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"727624bea021\",\"password\":\"legacyPass1\",\"mode\":\"student\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eligible").value(true))
                .andExpect(jsonPath("$.email").value("rithika0182006@gmail.com"));

        // 2. After user confirms email in Supabase, /supabase-login links supabase_user_id preserving primary ID & hash
        mockMvc.perform(post("/api/auth/supabase-login")
                        .header("Authorization", "Bearer legacy-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"student\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.id").value("student-727624bea021"))
                .andExpect(jsonPath("$.profile.role").value("student"));

        Profile linkedLegacy = profileRepository.findById("student-727624bea021").orElseThrow();
        assertEquals(LEGACY_STUDENT_SUB, linkedLegacy.getSupabaseUserId());
        assertEquals(originalHash, linkedLegacy.getPasswordHash());
        assertEquals("student", linkedLegacy.getRole());

        // 3. Student attempting Admin login mode is rejected
        mockMvc.perform(post("/api/auth/supabase-login")
                        .header("Authorization", "Bearer legacy-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"admin\"}"))
                .andExpect(status().isForbidden());

        // 4. New confirmed Supabase signup creates profile keyed by sub
        mockMvc.perform(post("/api/auth/supabase-profile")
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.profile.id").value(NEW_STUDENT_SUB))
                .andExpect(jsonPath("$.profile.role").value("student"));

        // 5. Session restoration via /api/auth/me succeeds with valid JWT and rejects expired/missing JWT
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer new-student-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(NEW_STUDENT_SUB));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer expired-jwt"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectsProfileRolesAndAdminEndpointsAcrossProfileAndGenericDbControllers() throws Exception {
        // Ensure new student exists
        mockMvc.perform(post("/api/auth/supabase-profile")
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isCreated());

        // Unauthenticated profile creation / update / leaderboard reset rejected
        mockMvc.perform(post("/api/profiles")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"hack-1\",\"name\":\"Hacker\",\"role\":\"admin\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/db/profiles")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"hack-2\",\"name\":\"Hacker\",\"role\":\"admin\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/profiles/" + NEW_STUDENT_SUB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"admin\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/profiles/reset-leaderboard"))
                .andExpect(status().isUnauthorized());

        // Student cannot escalate own role via /api/profiles or /api/db/profiles
        mockMvc.perform(put("/api/profiles/" + NEW_STUDENT_SUB)
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"admin\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/db/profiles/" + NEW_STUDENT_SUB)
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"admin\"}"))
                .andExpect(status().isForbidden());

        // Student cannot edit another user's profile, create profiles, delete profiles, or reset leaderboard
        mockMvc.perform(put("/api/db/profiles/admin-001")
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hacked\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/db/profiles")
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":\"hack-3\",\"role\":\"admin\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/db/profiles/" + NEW_STUDENT_SUB)
                        .header("Authorization", "Bearer new-student-jwt"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/profiles/reset-leaderboard")
                        .header("Authorization", "Bearer new-student-jwt"))
                .andExpect(status().isForbidden());

        // Student CAN still edit their own non-role profile fields
        mockMvc.perform(put("/api/db/profiles/" + NEW_STUDENT_SUB)
                        .header("Authorization", "Bearer new-student-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Updated Student\",\"department\":\"Biotechnology\",\"year\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated Student"))
                .andExpect(jsonPath("$.role").value("student"));

        assertEquals("student", profileRepository.findById(NEW_STUDENT_SUB).orElseThrow().getRole());

        // Authenticated admin CAN modify role and reset leaderboard
        mockMvc.perform(put("/api/profiles/" + NEW_STUDENT_SUB)
                        .header("Authorization", "Bearer admin-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"admin\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("admin"));

        mockMvc.perform(post("/api/profiles/reset-leaderboard")
                        .header("Authorization", "Bearer admin-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Campus Leaderboard points reset to 0"));
    }
}
