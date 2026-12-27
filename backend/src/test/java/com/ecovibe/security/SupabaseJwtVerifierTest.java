package com.ecovibe.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class SupabaseJwtVerifierTest {

    private static final String ISSUER = "https://example.supabase.co/auth/v1";
    private static final String AUDIENCE = "authenticated";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Test
    void verifiesValidEs256TokenAndConfirmedSupabaseUser() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();

        AtomicReference<String> userEndpointJson = new AtomicReference<>();
        SupabaseJwtVerifier verifier = new SupabaseJwtVerifier(
                MAPPER, ISSUER, ISSUER + "/.well-known/jwks.json", ISSUER + "/user", "sb_publishable_test", AUDIENCE) {
            @Override
            protected String fetchSupabaseUserJson(String token) {
                return userEndpointJson.get();
            }
        };
        verifier.loadJwksFromJson(buildJwksJson((ECPublicKey) kp.getPublic(), "test-kid"));

        long exp = Instant.now().plusSeconds(3600).getEpochSecond();
        String jwt = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "Student@Campus.EDU",
                        "exp", exp,
                        "user_metadata", Map.of("student_id", "727624bea099", "name", "Test User")
                ));

        userEndpointJson.set(MAPPER.writeValueAsString(Map.of(
                "id", "11111111-2222-3333-4444-555555555555",
                "email", "student@campus.edu",
                "email_confirmed_at", "2026-12-26T10:00:00Z",
                "user_metadata", Map.of("student_id", "727624bea099", "name", "Test User")
        )));

        SupabaseJwtVerifier.VerifiedSupabaseUser confirmed = verifier.verifyConfirmedUser(jwt);
        assertEquals("11111111-2222-3333-4444-555555555555", confirmed.sub());
        assertEquals("student@campus.edu", confirmed.email());
        assertEquals("2026-12-26T10:00:00Z", confirmed.emailConfirmedAt());
        assertEquals("727624bea099", confirmed.userMetadata().get("student_id"));
    }

    @Test
    void rejectsUnconfirmedUserAndForgedUserMetadataEmailVerified() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();

        AtomicReference<String> userEndpointJson = new AtomicReference<>();
        SupabaseJwtVerifier verifier = new SupabaseJwtVerifier(
                MAPPER, ISSUER, ISSUER + "/.well-known/jwks.json", ISSUER + "/user", "sb_publishable_test", AUDIENCE) {
            @Override
            protected String fetchSupabaseUserJson(String token) {
                return userEndpointJson.get();
            }
        };
        verifier.loadJwksFromJson(buildJwksJson((ECPublicKey) kp.getPublic(), "test-kid"));

        // JWT carries forged user_metadata.email_verified = true AND forged top-level email_verified = true
        String forgedJwt = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "attacker@campus.edu",
                        "email_verified", true,
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond(),
                        "user_metadata", Map.of("email_verified", true)
                ));

        // Authoritative /auth/v1/user shows email_confirmed_at is null
        userEndpointJson.set(MAPPER.writeValueAsString(Map.of(
                "id", "11111111-2222-3333-4444-555555555555",
                "email", "attacker@campus.edu",
                "user_metadata", Map.of("email_verified", true)
        )));

        assertThrows(SupabaseJwtVerifier.UnconfirmedEmailException.class, () -> verifier.verifyConfirmedUser(forgedJwt));
    }

    @Test
    void rejectsMismatchedSupabaseUserIdOrEmail() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();

        AtomicReference<String> userEndpointJson = new AtomicReference<>();
        SupabaseJwtVerifier verifier = new SupabaseJwtVerifier(
                MAPPER, ISSUER, ISSUER + "/.well-known/jwks.json", ISSUER + "/user", "sb_publishable_test", AUDIENCE) {
            @Override
            protected String fetchSupabaseUserJson(String token) {
                return userEndpointJson.get();
            }
        };
        verifier.loadJwksFromJson(buildJwksJson((ECPublicKey) kp.getPublic(), "test-kid"));

        String jwt = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond()
                ));

        // Mismatched user ID
        userEndpointJson.set(MAPPER.writeValueAsString(Map.of(
                "id", "99999999-2222-3333-4444-555555555555",
                "email", "student@campus.edu",
                "email_confirmed_at", "2026-12-26T10:00:00Z"
        )));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verifyConfirmedUser(jwt));

        // Mismatched email
        userEndpointJson.set(MAPPER.writeValueAsString(Map.of(
                "id", "11111111-2222-3333-4444-555555555555",
                "email", "other@campus.edu",
                "email_confirmed_at", "2026-12-26T10:00:00Z"
        )));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verifyConfirmedUser(jwt));
    }

    @Test
    void rejectsTamperedExpiredWrongIssuerOrAudienceTokens() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();

        SupabaseJwtVerifier verifier = new SupabaseJwtVerifier(
                MAPPER, ISSUER, ISSUER + "/.well-known/jwks.json", ISSUER + "/user", "sb_publishable_test", AUDIENCE);
        verifier.loadJwksFromJson(buildJwksJson((ECPublicKey) kp.getPublic(), "test-kid"));

        String expiredJwt = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().minusSeconds(120).getEpochSecond()
                ));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(expiredJwt));

        String validJwt = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond()
                ));
        String[] parts = validJwt.split("\\.");
        String tampered = parts[0] + "." + parts[1] + "A." + parts[2];
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(tampered));

        String wrongIssuer = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", "https://evil.supabase.co/auth/v1",
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond()
                ));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(wrongIssuer));

        String wrongAudience = signEs256(
                kp,
                "test-kid",
                Map.of(
                        "iss", ISSUER,
                        "aud", "other-app",
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond()
                ));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(wrongAudience));
    }

    @Test
    void handlesKeyRotationAndRejectsUnknownKidOrUnsupportedAlg() throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp1 = kpg.generateKeyPair();
        KeyPair kp2 = kpg.generateKeyPair();

        SupabaseJwtVerifier verifier = new SupabaseJwtVerifier(
                MAPPER, ISSUER, ISSUER + "/.well-known/jwks.json", ISSUER + "/user", "sb_publishable_test", AUDIENCE);
        verifier.loadJwksFromJson(buildJwksJson((ECPublicKey) kp1.getPublic(), "kid-1"));

        String unknownKidToken = signEs256(
                kp2,
                "kid-2",
                Map.of(
                        "iss", ISSUER,
                        "aud", AUDIENCE,
                        "sub", "11111111-2222-3333-4444-555555555555",
                        "email", "student@campus.edu",
                        "exp", Instant.now().plusSeconds(3600).getEpochSecond()
                ));
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(unknownKidToken));

        verifier.loadJwksFromJson(buildJwksJson(List.of(
                Map.entry("kid-1", (ECPublicKey) kp1.getPublic()),
                Map.entry("kid-2", (ECPublicKey) kp2.getPublic())
        )));
        assertEquals("11111111-2222-3333-4444-555555555555", verifier.verify(unknownKidToken).sub());

        String hs256 = b64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\",\"kid\":\"kid-1\"}".getBytes(StandardCharsets.UTF_8))
                + "." + b64Url("{\"sub\":\"111\"}".getBytes(StandardCharsets.UTF_8))
                + ".forged";
        assertThrows(SupabaseJwtVerifier.InvalidJwtException.class, () -> verifier.verify(hs256));
    }

    private static String buildJwksJson(ECPublicKey pub, String kid) throws Exception {
        return buildJwksJson(List.of(Map.entry(kid, pub)));
    }

    private static String buildJwksJson(List<Map.Entry<String, ECPublicKey>> keys) throws Exception {
        return MAPPER.writeValueAsString(Map.of(
                "keys", keys.stream().map(entry -> {
                    ECPublicKey pub = entry.getValue();
                    byte[] x = toFixed32(pub.getW().getAffineX());
                    byte[] y = toFixed32(pub.getW().getAffineY());
                    return Map.of(
                            "kty", "EC",
                            "crv", "P-256",
                            "use", "sig",
                            "alg", "ES256",
                            "kid", entry.getKey(),
                            "x", b64Url(x),
                            "y", b64Url(y)
                    );
                }).toList()
        ));
    }

    private static String signEs256(KeyPair kp, String kid, Map<String, Object> claims) throws Exception {
        String header = b64Url(MAPPER.writeValueAsBytes(Map.of("alg", "ES256", "typ", "JWT", "kid", kid)));
        String payload = b64Url(MAPPER.writeValueAsBytes(claims));
        String signingInput = header + "." + payload;

        Signature sig = Signature.getInstance("SHA256withECDSA");
        sig.initSign(kp.getPrivate());
        sig.update(signingInput.getBytes(StandardCharsets.US_ASCII));
        byte[] der = sig.sign();
        byte[] jose = derToJose(der);
        return signingInput + "." + b64Url(jose);
    }

    private static byte[] derToJose(byte[] der) {
        int rLen = der[3] & 0xff;
        int rOffset = 4;
        int sLenIdx = 4 + rLen + 1;
        int sLen = der[sLenIdx] & 0xff;
        int sOffset = sLenIdx + 1;

        byte[] out = new byte[64];
        copyFixed32(der, rOffset, rLen, out, 0);
        copyFixed32(der, sOffset, sLen, out, 32);
        return out;
    }

    private static void copyFixed32(byte[] src, int offset, int len, byte[] dest, int destOffset) {
        int start = offset;
        int actualLen = len;
        while (actualLen > 32 && src[start] == 0) {
            start++;
            actualLen--;
        }
        System.arraycopy(src, start, dest, destOffset + (32 - actualLen), actualLen);
    }

    private static byte[] toFixed32(BigInteger value) {
        byte[] raw = value.toByteArray();
        byte[] out = new byte[32];
        int srcPos = raw.length > 32 ? raw.length - 32 : 0;
        int copyLen = Math.min(raw.length, 32);
        System.arraycopy(raw, srcPos, out, 32 - copyLen, copyLen);
        return out;
    }

    private static String b64Url(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
