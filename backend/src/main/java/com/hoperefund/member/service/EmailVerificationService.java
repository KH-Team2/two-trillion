package com.hoperefund.member.service;

import com.hoperefund.common.exception.BusinessException;
import com.hoperefund.member.client.EmailSender;
import com.hoperefund.member.dto.EmailVerificationResponseDTO;
import com.hoperefund.member.mapper.MemberMapper;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * 회원가입 이메일 인증. 순서: 인증번호 발송(EmailSender) → 인증번호 확인 → (가입할 때) 인증 완료 확인 · 사용 처리
 * ERD 에 가입 전 인증 테이블이 없어 서버 메모리에 보관한다 (docs/tasks.md 「이메일 인증 방식」).
 * 서버를 다시 켜면 진행 중인 인증은 사라진다 (다시 인증하면 된다).
 */
@Slf4j
@Service
public class EmailVerificationService {

    static final Duration CODE_VALID = Duration.ofMinutes(5); // 인증번호 유효 시간
    static final Duration VERIFIED_VALID = Duration.ofMinutes(30); // 인증 완료 후 가입까지 허용 시간
    static final int MAX_FAIL_COUNT = 5; // 인증번호 확인 최대 실패 횟수

    private static final String FAIL_MESSAGE = "인증 코드가 맞지 않거나 만료됐어요";
    private static final String LIMIT_MESSAGE = "인증 코드를 5번 틀렸어요. 인증번호를 다시 받아 주세요";

    private final MemberMapper memberMapper;
    private final PasswordEncoder passwordEncoder;
    private final EmailSender emailSender; // 메일 발송 (MAIL_MODE: log = 로그만 · smtp = 실제 발송)
    private final Clock clock;
    private final boolean devCodeEnabled;
    private final SecureRandom random = new SecureRandom(); // 추측할 수 없는 난수 (Random 은 예측 가능)

    // 번호표(verificationId) → 인증 진행 상태. 여러 요청이 동시에 써도 안전한 Map
    private final Map<String, Verification> verifications = new ConcurrentHashMap<>();

    @Autowired
    public EmailVerificationService(
            MemberMapper memberMapper,
            PasswordEncoder passwordEncoder,
            EmailSender emailSender,
            @Value("${member.email-verification.dev-code-enabled:false}") boolean devCodeEnabled) {
        this(memberMapper, passwordEncoder, emailSender, Clock.systemUTC(), devCodeEnabled);
    }

    // 테스트용: 시각(Clock)을 바꿔 만료를 확인할 수 있게 한다
    EmailVerificationService(
            MemberMapper memberMapper,
            PasswordEncoder passwordEncoder,
            EmailSender emailSender,
            Clock clock,
            boolean devCodeEnabled) {
        this.memberMapper = memberMapper;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
        this.clock = clock;
        this.devCodeEnabled = devCodeEnabled;
    }

    // 인증번호 발송. 이미 가입된 이메일이면 보내지 않는다
    public EmailVerificationResponseDTO send(String rawEmail) {
        String email = normalize(rawEmail);
        // [수정 12/02 고은] 탈퇴 후 30일 이내 이메일은 "복구 가입"에 쓰이므로 인증번호를 보내 준다
        // 이유: 여기서 막으면 복구하려는 사람이 이메일 인증을 못 해서 가입(복구)이 안 됨
        if (memberMapper.countByEmail(email) > 0
                && memberMapper.countRestorableByEmail(email) == 0) {
            throw new BusinessException(HttpStatus.CONFLICT, "DUPLICATE_EMAIL", "이미 가입된 이메일이에요");
        }

        removeExpired();

        String code = String.format("%06d", random.nextInt(1_000_000)); // 000000 ~ 999999
        String verificationId = UUID.randomUUID().toString();
        Instant expiresAt = clock.instant().plus(CODE_VALID);

        // 메일을 먼저 보낸다. 못 보내면 예외(503)가 나가고, 쓸 수 없는 인증 기록은 남기지 않는다
        emailSender.sendVerificationCode(email, code);

        // 인증번호 원문은 보관하지 않고 BCrypt 해시만 둔다
        String codeHash = passwordEncoder.encode(code);
        verifications.put(verificationId, new Verification(email, codeHash, expiresAt));
        log.info("이메일 인증번호 발급"); // 인증번호 · 이메일은 로그에 남기지 않는다

        String devCode = devCodeEnabled ? code : null; // 개발용 설정일 때만 응답에 담는다
        return new EmailVerificationResponseDTO(verificationId, expiresAt, devCode);
    }

    // 인증번호 확인. 맞으면 인증 완료로 표시한다
    public void confirm(String verificationId, String code) {
        Verification v = verifications.get(verificationId);
        Instant now = clock.instant();

        if (v == null) {
            throw badRequest("VERIFICATION_FAILED", FAIL_MESSAGE);
        }
        // 같은 번호표로 동시에 확인 요청이 와도 실패 횟수가 빠지지 않게 한 번에 하나씩 처리
        synchronized (v) {
            if (v.verified) {
                return; // 이미 인증 완료 (버튼 두 번 클릭)
            }
            if (!now.isBefore(v.expiresAt)) {
                verifications.remove(verificationId);
                throw badRequest("VERIFICATION_EXPIRED", FAIL_MESSAGE);
            }
            if (!passwordEncoder.matches(code, v.codeHash)) {
                v.failCount++;
                // 6자리 숫자는 경우의 수가 적어서, 계속 넣어 보며 맞히지 못하게 횟수를 제한한다
                if (v.failCount >= MAX_FAIL_COUNT) {
                    verifications.remove(verificationId);
                    throw badRequest("VERIFICATION_LIMIT", LIMIT_MESSAGE);
                }
                throw badRequest("VERIFICATION_FAILED", FAIL_MESSAGE);
            }
            v.verified = true;
            v.verifiedUntil = now.plus(VERIFIED_VALID);
        }
    }

    // 가입 전: 이 번호표가 같은 이메일로 인증을 마쳤는지 확인 (아니면 400)
    public void requireVerified(String verificationId, String email) {
        Verification v = verifications.get(verificationId);
        Instant now = clock.instant();

        if (v == null || !v.verified || !v.email.equals(email) || !now.isBefore(v.verifiedUntil)) {
            throw badRequest("EMAIL_NOT_VERIFIED", "이메일 인증을 완료해 주세요");
        }
    }

    // 가입 저장 후: 같은 인증으로 다시 가입하지 못하게 지운다
    public void complete(String verificationId) {
        verifications.remove(verificationId);
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    // 시간이 지난 인증 기록을 지운다 (메모리가 계속 늘지 않게)
    private void removeExpired() {
        Instant now = clock.instant();
        verifications.values().removeIf(v -> v.isExpired(now));
    }

    private static BusinessException badRequest(String code, String message) {
        return new BusinessException(HttpStatus.BAD_REQUEST, code, message);
    }

    // 인증 진행 상태 1건 (메모리 보관용)
    private static final class Verification {
        private final String email; // 소문자
        private final String codeHash; // 인증번호 BCrypt 해시
        private final Instant expiresAt; // 인증번호 만료 시각
        private int failCount;
        private boolean verified;
        private Instant verifiedUntil; // 이 시각까지 가입해야 한다

        private Verification(String email, String codeHash, Instant expiresAt) {
            this.email = email;
            this.codeHash = codeHash;
            this.expiresAt = expiresAt;
        }

        // 인증 전에는 인증번호 만료 시각, 인증 후에는 가입 마감 시각이 지나면 지운다
        private boolean isExpired(Instant now) {
            Instant end = verified ? verifiedUntil : expiresAt;
            return !now.isBefore(end);
        }
    }
}
