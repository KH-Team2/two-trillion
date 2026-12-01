package com.hoperefund.common.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * 로그인 토큰(JWT) 발급(로그인) · 검사(JWT 필터) · 무효 처리(로그아웃) (F-01-02 · decisions/0004).
 * JWT = 헤더.내용.서명 세 부분을 점으로 이은 문자열. 서명 덕분에 내용이 바뀌면 검사에서 걸러진다.
 * 토큰은 DB 에 저장하지 않는다. 내용: 회원번호 · 아이디 · 역할 · 토큰 번호(jti) · 만료 시각 (비밀번호는 넣지 않는다).
 * 로그아웃한 토큰 번호는 ERD 에 저장 테이블이 없어 서버 메모리에 둔다 → 서버를 다시 켜면 목록이 사라진다.
 */
@Service
public class TokenService {

    public static final String TOKEN_TYPE = "Bearer";

    private static final int MIN_SECRET_BYTES = 32; // HS256 최소 키 길이 (256비트)
    private static final String CLAIM_LOGIN_ID = "loginId";
    private static final String CLAIM_ROLE = "role";

    private final SecretKey key;
    private final Duration validity;
    private final Clock clock;

    // 로그아웃한 토큰 번호(jti) → 그 토큰의 만료 시각 (만료가 지나면 목록에서 지운다)
    private final Map<String, Instant> loggedOut = new ConcurrentHashMap<>();

    // [추가 12/01 고은] 회원번호 → 「이 시각까지 발급된 토큰은 모두 무효」 기준 시각 (비밀번호 변경 · 탈퇴 때 넣는다)
    // 이유: 로그아웃 목록(loggedOut)은 토큰 1개만 막아서, 다른 기기 · 브라우저에서 받은 토큰은 계속 쓸 수 있었음
    // ERD 에 저장할 칸이 없어 로그아웃 목록처럼 서버 메모리에 둔다 (DB 변경 마감 · 12/01)
    //   → 서버를 다시 켜면 목록이 사라져, 그 전에 받은 토큰이 만료(최대 jwt.expiration)까지 다시 통과한다
    private final Map<Long, Instant> revokedBefore = new ConcurrentHashMap<>();

    // application.yml 의 jwt.* 값을 받는다 ("2h" 같은 글자가 Duration 으로 바뀐다)
    @Autowired
    public TokenService(
            @Value("${jwt.secret:}") String secret,
            @Value("${jwt.expiration:2h}") Duration validity) {
        this(secret, validity, Clock.systemUTC());
    }

    // 테스트용: 시각(Clock)을 바꿔 만료를 확인할 수 있게 한다
    TokenService(String secret, Duration validity, Clock clock) {
        byte[] secretBytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < MIN_SECRET_BYTES) {
            // 비밀키 없이 켜지면 아무나 토큰을 만들 수 있으므로 서버를 켜지 않는다 (키 값은 메시지에 넣지 않음)
            throw new IllegalStateException(
                    "JWT_SECRET 환경변수를 " + MIN_SECRET_BYTES + "바이트 이상으로 설정해 주세요 (.env.example 참고)");
        }
        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.validity = validity;
        this.clock = clock;
    }

    // 로그인 성공 시 토큰 발급
    public IssuedToken issue(long memberId, String loginId, String role) {
        Instant now = clock.instant();
        Instant expiresAt = now.plus(validity);

        String token =
                Jwts.builder()
                        .subject(String.valueOf(memberId)) // 토큰의 주인 (회원번호)
                        .claim(CLAIM_LOGIN_ID, loginId)
                        .claim(CLAIM_ROLE, role)
                        .id(UUID.randomUUID().toString()) // 토큰 번호 → 로그아웃 때 이 번호로 막는다
                        .issuedAt(Date.from(now))
                        .expiration(Date.from(expiresAt))
                        .signWith(key) // 서버만 아는 키로 서명
                        .compact();
        return new IssuedToken(token, expiresAt);
    }

    // 토큰 검사: 서명 · 만료 · 로그아웃 여부를 확인하고, 통과하면 로그인 정보를 돌려준다
    public Optional<TokenInfo> verify(String token) {
        try {
            Claims claims =
                    Jwts.parser()
                            .verifyWith(key)
                            .clock(() -> Date.from(clock.instant()))
                            .build()
                            .parseSignedClaims(token) // 서명 · 만료 시각을 여기서 검사한다
                            .getPayload();

            String tokenId = claims.getId();
            if (tokenId == null || loggedOut.containsKey(tokenId)) {
                return Optional.empty();
            }
            // [추가 12/01 고은] 비밀번호 변경 · 탈퇴 전에 발급된 토큰이면 무효 (기준 시각과 같은 초도 무효)
            long memberId = Long.parseLong(claims.getSubject());
            if (isRevoked(memberId, claims.getIssuedAt())) {
                return Optional.empty();
            }
            return Optional.of(
                    new TokenInfo(
                            memberId,
                            claims.get(CLAIM_LOGIN_ID, String.class),
                            claims.get(CLAIM_ROLE, String.class),
                            tokenId,
                            claims.getExpiration().toInstant()));
        } catch (JwtException | IllegalArgumentException e) {
            // 위조 · 만료 · 형식 오류 → 로그인 안 한 것으로 본다 (토큰 값은 로그에 남기지 않는다)
            return Optional.empty();
        }
    }

    // 로그아웃: 그 토큰을 만료 시각까지 무효 목록에 둔다
    public void logout(TokenInfo tokenInfo) {
        removeExpired();
        loggedOut.put(tokenInfo.tokenId(), tokenInfo.expiresAt());
    }

    // [추가 12/01 고은] 그 회원의 토큰을 지금 시각까지 발급된 것 모두 무효로 (비밀번호 변경 · 탈퇴 · 다른 기기 포함)
    // 토큰의 발급 시각(iat)은 초 단위로 저장되므로 기준 시각도 초 단위로 자른다
    //   → 바꾸기 직전 같은 초에 받은 토큰도 막힌다 (대신 바꾼 뒤 1초 안에 다시 받은 토큰도 막힘 · 다시 로그인하면 됨)
    public void revokeAll(long memberId) {
        removeExpired();
        revokedBefore.put(memberId, clock.instant().truncatedTo(ChronoUnit.SECONDS));
    }

    // [추가 12/01 고은] 발급 시각이 기준 시각과 같거나 앞이면 무효 · 발급 시각이 없는 토큰도 무효(우리 서버는 항상 넣음)
    private boolean isRevoked(long memberId, Date issuedAt) {
        Instant cutoff = revokedBefore.get(memberId);
        if (cutoff == null) {
            return false;
        }
        return issuedAt == null || !issuedAt.toInstant().isAfter(cutoff);
    }

    // 만료된 토큰은 서명 검사에서 이미 걸러지므로 목록에서 지운다 (메모리가 계속 늘지 않게)
    // [수정 12/01 고은] 기준 시각 목록도 같이 정리 · 기준 시각 + 유효시간이 지나면 그 전에 받은 토큰은 모두 만료됐으므로 지운다
    private void removeExpired() {
        Instant now = clock.instant();
        loggedOut.values().removeIf(expiresAt -> !expiresAt.isAfter(now));
        revokedBefore.values().removeIf(cutoff -> !cutoff.plus(validity).isAfter(now));
    }

    // 발급한 토큰과 만료 시각
    public record IssuedToken(String token, Instant expiresAt) {}

    // 토큰에서 꺼낸 로그인 정보. JWT 필터가 로그인 정보의 details 에 넣는다
    // Controller 에서 회원번호만 필요하면 @AuthenticationPrincipal Long memberId 로 받는다
    public record TokenInfo(
            long memberId, String loginId, String role, String tokenId, Instant expiresAt) {}
}
