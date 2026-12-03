package com.hoperefund.member.service;

import com.hoperefund.common.exception.BusinessException;
import com.hoperefund.common.service.TokenService;
import com.hoperefund.common.service.TokenService.TokenInfo;
import com.hoperefund.member.dto.MemberWithdrawalRequestDTO;
import com.hoperefund.member.mapper.MemberMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 회원 탈퇴 (F-01-05 · D-05 · D-21).
 *
 * <pre>
 * ① 로그인한 회원의 비밀번호 확인 ── 없거나 이미 탈퇴 → 404 · 틀림 → 400 CURRENT_PASSWORD_MISMATCH
 * ② MEMBER UPDATE: STATUS = WITHDRAWN · WITHDRAWN_AT = SYSDATE · ROLE = USER (아이디 · 이메일은 유지)
 * ③ 지금 쓰는 토큰을 무효로 (로그아웃) · 그 회원의 다른 토큰도 모두 무효 (12/01)
 * </pre>
 *
 * 보호 관리자(admin.protected-member-id · 기본 1001)는 탈퇴할 수 없다 → 409 PROTECTED_ADMIN (12/01 · 관리자 최소 1명)
 *
 * 30일 유예기간 동안 아이디 · 이메일을 그대로 두므로 같은 아이디 · 이메일로 다시 가입할 수 없다 (중복확인이 탈퇴 회원도 센다).
 * 30일이 지난 회원의 식별 불가 처리는 여기서 하지 않는다 (97_데이터정리.sql 2-2 · 하루 한 번).
 * 문의 · 접근 기록(INQUIRY · ACCESS_LOG)은 지우지 않는다 (10/26 확정).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MemberWithdrawalService {

    static final String NOT_FOUND_MESSAGE = "회원 정보를 찾을 수 없어요";
    static final String PASSWORD_MISMATCH_MESSAGE = "비밀번호가 맞지 않아요";
    // [추가 12/01 고은] 보호 관리자 탈퇴를 막을 때 화면에 보낼 문구
    static final String PROTECTED_ADMIN_MESSAGE = "대표 관리자 계정은 탈퇴할 수 없어요";

    private final MemberMapper memberMapper;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    // [추가 12/01 고은] 탈퇴 · 권한 해제를 막을 대표 관리자 회원번호 (application.yml admin.protected-member-id)
    // 이유: 관리자가 한 명도 없으면 관리자 기능을 아무도 쓸 수 없음 → 이 회원은 항상 관리자로 남긴다
    // final 이 아니라 생성자에 들어가지 않는다 → Spring 이 객체를 만든 뒤 설정값을 넣어 준다
    //   (테스트에서 new 로 만들면 기본값 1001 그대로)
    @Value("${admin.protected-member-id:1001}")
    private long protectedAdminId = 1001L;

    @Transactional
    public void withdraw(long memberId, MemberWithdrawalRequestDTO request, TokenInfo tokenInfo) {
        // [추가 12/01 고은] 대표 관리자는 탈퇴 불가 → 409 · 비밀번호 확인보다 먼저 (맞든 틀리든 결과가 같음)
        if (memberId == protectedAdminId) {
            log.warn("대표 관리자 탈퇴 시도 차단: memberId={}", memberId);
            throw new BusinessException(
                    HttpStatus.CONFLICT, "PROTECTED_ADMIN", PROTECTED_ADMIN_MESSAGE);
        }

        // ① 비밀번호 확인 (탈퇴하지 않은 본인만 조회됨)
        String passwordHash = memberMapper.selectPassword(memberId);
        if (passwordHash == null) {
            throw notFound();
        }
        if (!passwordMatches(request.getPassword(), passwordHash)) {
            log.warn("회원 탈퇴 비밀번호 불일치: memberId={}", memberId);
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST, "CURRENT_PASSWORD_MISMATCH", PASSWORD_MISMATCH_MESSAGE);
        }

        // ② 상태 · 탈퇴일을 한 문장에서 같이 바꾼다 → CK_MEMBER_WITHDRAWN(ORA-02290) 위반이 나지 않음
        // 0행 = 그사이 다른 요청으로 이미 탈퇴됨
        if (memberMapper.withdrawMember(memberId) == 0) {
            throw notFound();
        }

        // ③ 로그아웃 (토큰 값은 로그에 남기지 않는다)
        if (tokenInfo != null) {
            tokenService.logout(tokenInfo);
        }
        // [추가 12/01 고은] 다른 기기 · 브라우저에서 받은 토큰도 모두 무효 (위 로그아웃은 지금 토큰 1개만 막음)
        tokenService.revokeAll(memberId);
        log.info("회원 탈퇴: memberId={}", memberId);
    }

    // BCrypt 는 72바이트가 넘는 비밀번호에 오류를 내므로, 그 경우도 "틀린 비밀번호"로 처리한다 (LoginService 와 같음)
    private boolean passwordMatches(String rawPassword, String passwordHash) {
        try {
            return passwordEncoder.matches(rawPassword, passwordHash);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static BusinessException notFound() {
        return new BusinessException(HttpStatus.NOT_FOUND, "NOT_FOUND", NOT_FOUND_MESSAGE);
    }
}
