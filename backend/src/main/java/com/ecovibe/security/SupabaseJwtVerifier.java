package com.ecovibe.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SupabaseJwtVerifier {

    public record SupabaseClaims(String sub, String email, Map<String, Object> userMetadata) {}

    public record VerifiedSupabaseUser(
            String sub,
            String email,
            Map<String, Object> userMetadata,
            String emailConfirmedAt) {}

    public static class InvalidJwtException extends RuntimeException {
        public InvalidJwtException(String message) {
            super(message);
        }

        public InvalidJwtException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    public static class UnconfirmedEmailException extends RuntimeException {
        public UnconfirmedEmailException(String message) {
            super(message);
        }
    }

    private static final long CLOCK_SKEW_SECONDS = 30L;
    private static final long JWKS_CACHE_TTL_SECONDS = 300L;
    private static final long MIN_REFRESH_INTERVAL_SECONDS = 15L;

    private final ObjectMapper objectMapper;
    private final String issuer;
    private final String jwksUrl;
    private final String userUrl;
    private final String publishableKey;
    private final String expectedAudience;
    private final HttpClient httpClient;

    private volatile Map<String, CachedJwk> cachedKeys = new ConcurrentHashMap<>();
    private volatile Instant cacheLoadedAt = Instant.EPOCH;
    private volatile Instant lastRefreshAttemptAt = Instant.EPOCH;

    private record CachedJwk(PublicKey publicKey, String alg) {}

    @Autowired
    public SupabaseJwtVerifier(
            ObjectMapper objectMapper,
            @Value("${supabase.auth.issuer}") String issuer,
            @Value("${supabase.auth.jwks-url}") String jwksUrl,
            @Value("${supabase.auth.user-url:}") String userUrl,
            @Value("${supabase.auth.publishable-key:}") String publishableKey,
            @Value("${supabase.auth.audience:authenticated}") String expectedAudience) {
        this.objectMapper = objectMapper;
        this.issuer = issuer == null ? "" : issuer.replaceAll("/+$", "");
        this.jwksUrl = jwksUrl;
        this.userUrl = (userUrl == null || userUrl.isBlank())
                ? (this.issuer.isEmpty() ? "" : this.issuer + "/user")
                : userUrl.trim();
        this.publishableKey = publishableKey == null ? "" : publishableKey.trim();
        this.expectedAudience = expectedAudience;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public SupabaseClaims verify(String token) {
        if (token == null || token.isBlank()) {
            throw new InvalidJwtException("Missing bearer token");
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            throw new InvalidJwtException("Malformed JWT");
        }

        Map<String, Object> header = decodeJsonSegment(parts[0]);
        Map<String, Object> payload = decodeJsonSegment(parts[1]);

        String alg = stringVal(header.get("alg"));
        String kid = stringVal(header.get("kid"));
        if (!"ES256".equals(alg) && !"RS256".equals(alg)) {
            throw new InvalidJwtException("Unsupported JWT algorithm: " + (alg.isEmpty() ? "none" : alg));
        }

        CachedJwk jwk = resolvePublicKey(kid);
        if (!jwk.alg().isEmpty() && !jwk.alg().equals(alg)) {
            throw new InvalidJwtException("JWT algorithm does not match JWK");
        }

        byte[] signingInput = (parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII);
        byte[] signatureBytes = base64UrlDecode(parts[2]);

        verifySignature(alg, jwk.publicKey(), signingInput, signatureBytes);
        validateClaims(payload);

        String sub = stringVal(payload.get("sub"));
        String email = stringVal(payload.get("email")).toLowerCase();
        @SuppressWarnings("unchecked")
        Map<String, Object> userMetadata = payload.get("user_metadata") instanceof Map<?, ?> map
                ? (Map<String, Object>) map
                : Collections.emptyMap();

        return new SupabaseClaims(sub, email, userMetadata);
    }

    /**
     * Cryptographically verifies the JWT and queries Supabase Auth's authoritative
     * GET /auth/v1/user endpoint to confirm the user's ID, email, and email_confirmed_at.
     * Never trusts user_metadata.email_verified.
     */
    public VerifiedSupabaseUser verifyConfirmedUser(String token) {
        SupabaseClaims claims = verify(token);
        String userJson = fetchSupabaseUserJson(token);

        Map<String, Object> userPayload;
        try {
            userPayload = objectMapper.readValue(userJson, new TypeReference<>() {});
        } catch (Exception e) {
            throw new InvalidJwtException("Invalid response from Supabase Auth user endpoint", e);
        }

        String authUserId = stringVal(userPayload.get("id"));
        if (authUserId.isEmpty() || !authUserId.equals(claims.sub())) {
            throw new InvalidJwtException("Authenticated Supabase user ID does not match JWT subject");
        }

        String authEmail = stringVal(userPayload.get("email")).toLowerCase();
        if (authEmail.isEmpty()) {
            throw new InvalidJwtException("Authenticated Supabase user has no email address");
        }
        if (!claims.email().isEmpty() && !authEmail.equals(claims.email())) {
            throw new InvalidJwtException("Authenticated Supabase email does not match JWT email claim");
        }

        String confirmedAt = stringVal(userPayload.get("email_confirmed_at"));
        if (confirmedAt.isEmpty()) {
            confirmedAt = stringVal(userPayload.get("confirmed_at"));
        }
        if (confirmedAt.isEmpty()) {
            throw new UnconfirmedEmailException("Please verify your email address before signing in.");
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> authoritativeMetadata = userPayload.get("user_metadata") instanceof Map<?, ?> map
                ? (Map<String, Object>) map
                : claims.userMetadata();

        return new VerifiedSupabaseUser(authUserId, authEmail, authoritativeMetadata, confirmedAt);
    }

    protected String fetchSupabaseUserJson(String token) {
        if (userUrl.isEmpty() || publishableKey.isEmpty()) {
            throw new InvalidJwtException("Supabase Auth user verification endpoint is not configured");
        }
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(userUrl))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", publishableKey)
                    .header("Authorization", "Bearer " + token.trim())
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 401 || res.statusCode() == 403) {
                throw new InvalidJwtException("Supabase session is invalid or expired");
            }
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                throw new InvalidJwtException("Failed to verify Supabase user (HTTP " + res.statusCode() + ")");
            }
            return res.body();
        } catch (InvalidJwtException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidJwtException("Could not reach Supabase Auth user endpoint", e);
        }
    }

    /**
     * Allows tests or callers to supply JWKS JSON directly without network I/O.
     */
    void loadJwksFromJson(String jwksJson) {
        try {
            Map<String, Object> root = objectMapper.readValue(jwksJson, new TypeReference<>() {});
            Object rawKeys = root.get("keys");
            if (!(rawKeys instanceof List<?> keyList) || keyList.isEmpty()) {
                throw new InvalidJwtException("JWKS response contains no keys");
            }
            Map<String, CachedJwk> next = new ConcurrentHashMap<>();
            for (Object item : keyList) {
                if (!(item instanceof Map<?, ?> jwk)) continue;
                String use = stringVal(jwk.get("use"));
                if (!use.isEmpty() && !"sig".equals(use)) continue;

                String kid = stringVal(jwk.get("kid"));
                String kty = stringVal(jwk.get("kty"));
                String alg = stringVal(jwk.get("alg"));
                PublicKey publicKey;
                if ("EC".equals(kty)) {
                    publicKey = buildEcPublicKey(jwk);
                } else if ("RSA".equals(kty)) {
                    publicKey = buildRsaPublicKey(jwk);
                } else {
                    continue;
                }
                CachedJwk cached = new CachedJwk(publicKey, alg);
                if (!kid.isEmpty()) {
                    next.put(kid, cached);
                } else {
                    next.putIfAbsent("_default", cached);
                }
            }
            if (next.isEmpty()) {
                throw new InvalidJwtException("No supported verification keys in JWKS");
            }
            this.cachedKeys = next;
            this.cacheLoadedAt = Instant.now();
        } catch (InvalidJwtException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidJwtException("Failed to parse JWKS", e);
        }
    }

    private CachedJwk resolvePublicKey(String kid) {
        Instant now = Instant.now();
        boolean stale = now.isAfter(cacheLoadedAt.plusSeconds(JWKS_CACHE_TTL_SECONDS));
        boolean missingKid = !kid.isEmpty() && !cachedKeys.containsKey(kid);
        boolean canRefresh = now.isAfter(lastRefreshAttemptAt.plusSeconds(MIN_REFRESH_INTERVAL_SECONDS));

        if (cachedKeys.isEmpty() || (stale && canRefresh) || (missingKid && canRefresh)) {
            refreshJwksIfNeeded(kid);
        }

        CachedJwk key;
        if (!kid.isEmpty()) {
            key = cachedKeys.get(kid);
        } else {
            key = cachedKeys.get("_default");
            if (key == null && cachedKeys.size() == 1) {
                key = cachedKeys.values().iterator().next();
            }
        }
        if (key == null) {
            throw new InvalidJwtException("No matching JWK found for key id");
        }
        return key;
    }

    private synchronized void refreshJwksIfNeeded(String kid) {
        Instant now = Instant.now();
        boolean stillEmpty = cachedKeys.isEmpty();
        boolean stillStale = now.isAfter(cacheLoadedAt.plusSeconds(JWKS_CACHE_TTL_SECONDS));
        boolean stillMissingKid = !kid.isEmpty() && !cachedKeys.containsKey(kid);
        if (!stillEmpty && !stillStale && !stillMissingKid) {
            return;
        }
        if (!stillEmpty && !now.isAfter(lastRefreshAttemptAt.plusSeconds(MIN_REFRESH_INTERVAL_SECONDS))) {
            return;
        }
        lastRefreshAttemptAt = now;
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(jwksUrl))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                if (cachedKeys.isEmpty()) {
                    throw new InvalidJwtException("Failed to fetch Supabase JWKS (HTTP " + res.statusCode() + ")");
                }
                return;
            }
            loadJwksFromJson(res.body());
        } catch (InvalidJwtException e) {
            if (cachedKeys.isEmpty()) throw e;
        } catch (Exception e) {
            if (cachedKeys.isEmpty()) {
                throw new InvalidJwtException("Could not reach Supabase JWKS endpoint", e);
            }
        }
    }

    private void verifySignature(String alg, PublicKey key, byte[] signingInput, byte[] signatureBytes) {
        try {
            if ("ES256".equals(alg)) {
                byte[] derSignature = joseToDer(signatureBytes);
                Signature sig = Signature.getInstance("SHA256withECDSA");
                sig.initVerify(key);
                sig.update(signingInput);
                if (!sig.verify(derSignature)) {
                    throw new InvalidJwtException("Invalid JWT signature");
                }
            } else if ("RS256".equals(alg)) {
                Signature sig = Signature.getInstance("SHA256withRSA");
                sig.initVerify(key);
                sig.update(signingInput);
                if (!sig.verify(signatureBytes)) {
                    throw new InvalidJwtException("Invalid JWT signature");
                }
            } else {
                throw new InvalidJwtException("Unsupported JWT algorithm: " + alg);
            }
        } catch (InvalidJwtException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidJwtException("JWT signature verification failed", e);
        }
    }

    private void validateClaims(Map<String, Object> payload) {
        String tokenIssuer = stringVal(payload.get("iss")).replaceAll("/+$", "");
        if (issuer.isEmpty() || !issuer.equals(tokenIssuer)) {
            throw new InvalidJwtException("Invalid JWT issuer");
        }

        if (!audienceMatches(payload.get("aud"))) {
            throw new InvalidJwtException("Invalid JWT audience");
        }

        long now = Instant.now().getEpochSecond();
        long exp = longVal(payload.get("exp"), -1L);
        if (exp <= 0 || now - CLOCK_SKEW_SECONDS > exp) {
            throw new InvalidJwtException("JWT has expired");
        }

        long nbf = longVal(payload.get("nbf"), -1L);
        if (nbf > 0 && now + CLOCK_SKEW_SECONDS < nbf) {
            throw new InvalidJwtException("JWT is not valid yet");
        }

        String sub = stringVal(payload.get("sub"));
        if (sub.isEmpty()) {
            throw new InvalidJwtException("JWT missing subject claim");
        }
    }

    private boolean audienceMatches(Object rawAud) {
        if (expectedAudience == null || expectedAudience.isBlank()) return true;
        if (rawAud instanceof String s) {
            return expectedAudience.equals(s);
        }
        if (rawAud instanceof Collection<?> col) {
            return col.stream().map(String::valueOf).anyMatch(expectedAudience::equals);
        }
        return false;
    }

    private Map<String, Object> decodeJsonSegment(String segment) {
        try {
            byte[] bytes = base64UrlDecode(segment);
            return objectMapper.readValue(bytes, new TypeReference<>() {});
        } catch (Exception e) {
            throw new InvalidJwtException("Malformed JWT segment", e);
        }
    }

    private PublicKey buildEcPublicKey(Map<?, ?> jwk) throws Exception {
        String crv = stringVal(jwk.get("crv"));
        if (!"P-256".equals(crv)) {
            throw new InvalidJwtException("Unsupported EC curve: " + crv);
        }
        byte[] xBytes = base64UrlDecode(stringVal(jwk.get("x")));
        byte[] yBytes = base64UrlDecode(stringVal(jwk.get("y")));

        AlgorithmParameters params = AlgorithmParameters.getInstance("EC");
        params.init(new ECGenParameterSpec("secp256r1"));
        ECParameterSpec ecSpec = params.getParameterSpec(ECParameterSpec.class);

        ECPoint point = new ECPoint(new BigInteger(1, xBytes), new BigInteger(1, yBytes));
        KeyFactory kf = KeyFactory.getInstance("EC");
        return kf.generatePublic(new ECPublicKeySpec(point, ecSpec));
    }

    private PublicKey buildRsaPublicKey(Map<?, ?> jwk) throws Exception {
        byte[] nBytes = base64UrlDecode(stringVal(jwk.get("n")));
        byte[] eBytes = base64UrlDecode(stringVal(jwk.get("e")));
        RSAPublicKeySpec spec = new RSAPublicKeySpec(new BigInteger(1, nBytes), new BigInteger(1, eBytes));
        return KeyFactory.getInstance("RSA").generatePublic(spec);
    }

    /**
     * Converts IEEE P1363 (R || S, 64 bytes for P-256) JWS signature to ASN.1 DER format.
     */
    private static byte[] joseToDer(byte[] joseSig) {
        if (joseSig.length != 64) {
            throw new InvalidJwtException("Invalid ES256 signature length");
        }
        byte[] r = trimAndPadPositive(joseSig, 0, 32);
        byte[] s = trimAndPadPositive(joseSig, 32, 32);

        int seqLen = 2 + r.length + 2 + s.length;
        byte[] der = new byte[2 + seqLen];
        int idx = 0;
        der[idx++] = 0x30;
        der[idx++] = (byte) seqLen;
        der[idx++] = 0x02;
        der[idx++] = (byte) r.length;
        System.arraycopy(r, 0, der, idx, r.length);
        idx += r.length;
        der[idx++] = 0x02;
        der[idx++] = (byte) s.length;
        System.arraycopy(s, 0, der, idx, s.length);
        return der;
    }

    private static byte[] trimAndPadPositive(byte[] src, int offset, int len) {
        int start = offset;
        int end = offset + len;
        while (start < end - 1 && src[start] == 0) {
            start++;
        }
        int outLen = end - start;
        boolean needsZeroPrefix = (src[start] & 0x80) != 0;
        byte[] out = new byte[outLen + (needsZeroPrefix ? 1 : 0)];
        System.arraycopy(src, start, out, needsZeroPrefix ? 1 : 0, outLen);
        return out;
    }

    private static byte[] base64UrlDecode(String encoded) {
        return Base64.getUrlDecoder().decode(encoded);
    }

    private static String stringVal(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }

    private static long longVal(Object v, long fallback) {
        if (v instanceof Number n) return n.longValue();
        try {
            return v == null ? fallback : Long.parseLong(String.valueOf(v));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
