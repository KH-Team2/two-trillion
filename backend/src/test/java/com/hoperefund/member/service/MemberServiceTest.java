package com.hoperefund.member.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.hoperefund.common.exception.BusinessException;
import com.hoperefund.member.dto.MemberAvailabilityResponseDTO;
import com.hoperefund.member.dto.MemberInsertDTO;
import com.hoperefund.member.dto.MemberSignupRequestDTO;
import com.hoperefund.member.dto.MemberSignupResponseDTO;
import com.hoperefund.member.mapper.MemberMapper;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.invocation.InvocationOnMock;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * 회원가입 Service 테스트
 * DB 없이 Mapper · 이메일 인증을 대신해 업무 검증 · 암호화 · 저장 값을 확인한다.
 */
class MemberServiceTest {

    private static final LocalDate BIRTH_DATE = LocalDate.of(2000, 1, 15);

    private MemberMapper memberMapper;
    private PasswordEncoder passwordEncoder;
    private EmailVerificationService emailVerificationService;
    private MemberService memberService;

    @BeforeEach
    void setUp() {
        memberMapper = mock(MemberMapper.class);
        passwordEncoder = new BCryptPasswordEncoder();
        emailVerificationService = mock(EmailVerificationService.class);
        memberService = new MemberService(memberMapper, passwordEncoder, emailVerificationService);
    }

    // 가입 요청 (바꿔 볼 칸만 받고 나머지는 정상 값)
    private MemberSignupRequestDTO request(String id, String pw, String confirm, LocalDate birth) {
        MemberSignupRequestDTO request = new MemberSignupRequestDTO();
        request.setLoginId(id);
        request.setEmail(" Hope@Example.com ");
        request.setPassword(pw);
        request.setPasswordConfirm(confirm);
        request.setBirthDate(birth);
        request.setGender("M");
        request.setTermsAgreed(true);
        request.setPrivacyAgreed(true);
        request.setFinanceAgreed(true);
        request.setTermsVersion("v1.0");
        request.setPrivacyVersion("v1.0");
        request.setFinanceVersion("v1.0");
        request.setVerificationId("verify-1");
        return request;
    }

    private MemberSignupRequestDTO validRequest() {
        return request("Hope_User", "password123", "password123", BIRTH_DATE);
    }

    // insertMember 대역: XML 의 selectKey 처럼 새 번호(7)를 채운다
    private int assignMemberId(InvocationOnMock invocation) {
        invocation.<MemberInsertDTO>getArgument(0).setMemberId(7L);
        return 1;
    }

    // 정상 가입: 소문자 정리 · BCrypt 암호화 · 인증 확인 · 서버 지정 값 저장 · 인증 사용 처리
    @Test
    void signupSavesEncryptedMember() {

        given(memberMapper.countByLoginId("hope_user")).willReturn(0);
        given(memberMapper.countByEmail("hope@example.com")).willReturn(0);
        given(memberMapper.insertMember(any())).willAnswer(this::assignMemberId);

        MemberSignupResponseDTO response = memberService.signup(validRequest());

        ArgumentCaptor<MemberInsertDTO> captor = ArgumentCaptor.forClass(MemberInsertDTO.class);
        verify(memberMapper).insertMember(captor.capture());
        MemberInsertDTO saved = captor.getValue();

        assertThat(saved.getLoginId()).isEqualTo("hope_user");
        assertThat(saved.getEmail()).isEqualTo("hope@example.com");
        assertThat(saved.getPassword()).isNotEqualTo("password123").startsWith("$2");
        assertThat(passwordEncoder.matches("password123", saved.getPassword())).isTrue();
        assertThat(saved.getGender()).isEqualTo("M");
        assertThat(saved.getTermsVersion()).isEqualTo("v1.0");
        assertThat(saved.getEmailVerifiedYn()).isEqualTo("Y");
        assertThat(saved.getDataOrigin()).isEqualTo("INPUT");
        assertThat(response.getMemberId()).isEqualTo(7L);
        assertThat(response.getLoginId()).isEqualTo("hope_user");
        assertThat(response.getEmail()).isEqualTo("hope@example.com");
        assertThat(response.getName()).isNull();
        assertThat(response.getRole()).isEqualTo("USER");

        verify(emailVerificationService).requireVerified("verify-1", "hope@example.com");
        verify(emailVerificationService).complete("verify-1");
    }

    // 이메일 인증 미완료 → 저장 안 함
    @Test
    void unverifiedEmailThrows() {

        String message = "이메일 인증을 완료해 주세요";
        BusinessException notVerified =
                new BusinessException(HttpStatus.BAD_REQUEST, "EMAIL_NOT_VERIFIED", message);
        willThrow(notVerified)
                .given(emailVerificationService)
                .requireVerified("verify-1", "hope@example.com");

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .extracting("code")
                .isEqualTo("EMAIL_NOT_VERIFIED");

        verify(memberMapper, never()).insertMember(any());
    }

    // 인증 검사를 켰는데 번호표가 비어 있음 → 400 EMAIL_NOT_VERIFIED · 저장 안 함
    // [수정 11/17] 빈 값 검사를 DTO(@NotBlank) → Service로 옮김 (설정으로 인증을 끌 수 있게)
    @Test
    void blankVerificationIdThrowsWhenRequired() {

        MemberSignupRequestDTO blank = validRequest();
        blank.setVerificationId(" ");

        assertThatThrownBy(() -> memberService.signup(blank))
                .isInstanceOf(BusinessException.class)
                .extracting("code")
                .isEqualTo("EMAIL_NOT_VERIFIED");

        verify(memberMapper, never()).insertMember(any());
    }

    // 인증 검사를 끔(기본값 · 메일 발송 전) → 번호표 없이 가입 · EMAIL_VERIFIED_YN = N · 인증 기록은 건드리지 않음
    @Test
    void signupWithoutVerificationWhenNotRequired() {

        MemberService noVerification =
                new MemberService(memberMapper, passwordEncoder, emailVerificationService, false);
        MemberSignupRequestDTO noId = validRequest();
        noId.setGender("F");
        noId.setVerificationId(null);

        noVerification.signup(noId);

        ArgumentCaptor<MemberInsertDTO> captor = ArgumentCaptor.forClass(MemberInsertDTO.class);
        verify(memberMapper).insertMember(captor.capture());
        assertThat(captor.getValue().getEmailVerifiedYn()).isEqualTo("N");
        verifyNoInteractions(emailVerificationService);
    }

    // 비밀번호 확인 불일치 → 400
    @Test
    void passwordMismatchThrows() {

        MemberSignupRequestDTO mismatch =
                request("hope_user", "password123", "password999", BIRTH_DATE);

        assertThatThrownBy(() -> memberService.signup(mismatch))
                .isInstanceOf(BusinessException.class)
                .hasMessage("비밀번호 확인이 일치하지 않아요");

        verify(memberMapper, never()).insertMember(any());
    }

    // 만 14세 미만 → UNDER_AGE
    @Test
    void underAgeThrows() {

        LocalDate thirteen = LocalDate.now(ZoneId.of("Asia/Seoul")).minusYears(13);

        MemberSignupRequestDTO underAge =
                request("hope_user", "password123", "password123", thirteen);

        assertThatThrownBy(() -> memberService.signup(underAge))
                .isInstanceOf(BusinessException.class)
                .hasMessage("만 14세 이상만 가입할 수 있어요")
                .extracting("code")
                .isEqualTo("UNDER_AGE");
    }

    // 탈퇴 회원 형식 아이디 → INVALID_LOGIN_ID
    @Test
    void withdrawnPrefixLoginIdThrows() {

        MemberSignupRequestDTO withdrawnId =
                request("withdrawn_abc", "password123", "password123", BIRTH_DATE);

        assertThatThrownBy(() -> memberService.signup(withdrawnId))
                .isInstanceOf(BusinessException.class)
                .hasMessage("사용할 수 없는 아이디예요")
                .extracting("code")
                .isEqualTo("INVALID_LOGIN_ID");
    }

    // 중복 아이디 → DUPLICATE_LOGIN_ID
    @Test
    void duplicateLoginIdThrows() {

        given(memberMapper.countByLoginId("hope_user")).willReturn(1);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .hasMessage("이미 사용 중인 아이디예요")
                .extracting("code")
                .isEqualTo("DUPLICATE_LOGIN_ID");

        verify(memberMapper, never()).insertMember(any());
    }

    // 중복 이메일 (대소문자만 다른 경우 포함) → DUPLICATE_EMAIL
    @Test
    void duplicateEmailThrows() {

        given(memberMapper.countByLoginId("hope_user")).willReturn(0);
        given(memberMapper.countByEmail("hope@example.com")).willReturn(1);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .hasMessage("이미 가입된 이메일이에요")
                .extracting("code")
                .isEqualTo("DUPLICATE_EMAIL");
    }

    // [추가 12/01 고은] 탈퇴 후 30일 이내 같은 아이디 + 이메일로 가입 → 새 회원 없이 복구 · 중복 검사는 건너뜀
    @Test
    void signupRestoresWithdrawnMemberWithin30Days() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.of(11L));
        given(memberMapper.restoreMember(any())).willReturn(1);

        MemberSignupResponseDTO response = memberService.signup(validRequest());

        ArgumentCaptor<MemberInsertDTO> captor = ArgumentCaptor.forClass(MemberInsertDTO.class);
        verify(memberMapper).restoreMember(captor.capture());
        MemberInsertDTO restored = captor.getValue();

        assertThat(restored.getMemberId()).isEqualTo(11L);
        // 비밀번호는 새로 입력한 값으로 (암호화해서)
        assertThat(passwordEncoder.matches("password123", restored.getPassword())).isTrue();
        assertThat(restored.getEmailVerifiedYn()).isEqualTo("Y");
        assertThat(response.getMemberId()).isEqualTo(11L);
        assertThat(response.getLoginId()).isEqualTo("hope_user");

        verify(memberMapper, never()).insertMember(any());
        verify(memberMapper, never()).countByLoginId(any());
        verify(memberMapper, never()).countByEmail(any());
        verify(emailVerificationService).complete("verify-1");
    }

    // [추가 12/01 고은] 복구도 이메일 인증을 거친다 → 인증 안 했으면 복구하지 않음
    @Test
    void restoreNeedsEmailVerification() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.of(11L));
        BusinessException notVerified =
                new BusinessException(
                        HttpStatus.BAD_REQUEST, "EMAIL_NOT_VERIFIED", "이메일 인증을 완료해 주세요");
        willThrow(notVerified)
                .given(emailVerificationService)
                .requireVerified("verify-1", "hope@example.com");

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .extracting("code")
                .isEqualTo("EMAIL_NOT_VERIFIED");

        verify(memberMapper, never()).restoreMember(any());
    }

    // [추가 12/01 고은] 복구 대상이 아닌 경우(30일 지남 · 이메일 다름)는 기존대로 중복 오류
    @Test
    void notRestorableStaysDuplicate() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.empty());
        given(memberMapper.countByLoginId("hope_user")).willReturn(1);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .extracting("code")
                .isEqualTo("DUPLICATE_LOGIN_ID");

        verify(memberMapper, never()).restoreMember(any());
    }

    // [추가 12/02 고은] 탈퇴 계정의 아이디만 같고 이메일은 다름 → RESTORE_MISMATCH (alert 용)
    @Test
    void signupWithOnlyRestorableLoginIdIsMismatch() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.empty());
        given(memberMapper.countRestorableByLoginId("hope_user")).willReturn(1);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .extracting("code")
                .isEqualTo("RESTORE_MISMATCH");

        verify(memberMapper, never()).restoreMember(any());
        verify(memberMapper, never()).insertMember(any());
    }

    // [추가 12/02 고은] 탈퇴 계정의 이메일만 같고 아이디는 다름 → RESTORE_MISMATCH
    @Test
    void signupWithOnlyRestorableEmailIsMismatch() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.empty());
        given(memberMapper.countRestorableByEmail("hope@example.com")).willReturn(1);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .extracting("code")
                .isEqualTo("RESTORE_MISMATCH");

        verify(memberMapper, never()).restoreMember(any());
        verify(memberMapper, never()).insertMember(any());
    }

    // [추가 12/01 고은] 복구 UPDATE 가 0행(그사이 이미 복구) → DUPLICATE_MEMBER · 인증은 사용 처리하지 않음
    @Test
    void restoreRaceThrows() {

        given(memberMapper.selectRestorableMemberId("hope_user", "hope@example.com"))
                .willReturn(Optional.of(11L));
        given(memberMapper.restoreMember(any())).willReturn(0);

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .extracting("code")
                .isEqualTo("DUPLICATE_MEMBER");

        verify(emailVerificationService, never()).complete(any());
    }

    // 저장 중 키 충돌 → DUPLICATE_MEMBER, 인증은 사용 처리하지 않음
    @Test
    void duplicateKeyOnInsertThrows() {

        given(memberMapper.insertMember(any())).willThrow(new DuplicateKeyException("중복"));

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .extracting("code")
                .isEqualTo("DUPLICATE_MEMBER");

        verify(emailVerificationService, never()).complete(any());
    }

    // DB 저장 실패 (필수 칸 누락 등) → SIGNUP_FAILED 500
    @Test
    void dbFailureOnInsertThrows() {

        given(memberMapper.insertMember(any()))
                .willThrow(new DataIntegrityViolationException("ORA-01400"));

        assertThatThrownBy(() -> memberService.signup(validRequest()))
                .isInstanceOf(BusinessException.class)
                .hasMessage("가입 처리 중 오류가 발생했습니다")
                .extracting("status")
                .isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
    }

    // 아이디 중복확인: 대문자 입력도 소문자로 확인
    @Test
    void checkLoginIdNormalizesAndReportsDuplicate() {

        given(memberMapper.countByLoginId("test0001")).willReturn(1);

        MemberAvailabilityResponseDTO response = memberService.checkLoginId(" TEST0001 ");

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.getMessage()).isEqualTo("이미 사용 중인 아이디예요");
    }

    // [추가 12/01 고은] 아이디 중복확인: 탈퇴 후 30일 이내 아이디 → 사용 가능(true) + 복구 안내
    @Test
    void checkLoginIdGuidesRestoreWithin30Days() {

        given(memberMapper.countByLoginId("hope_user")).willReturn(1);
        given(memberMapper.countRestorableByLoginId("hope_user")).willReturn(1);

        MemberAvailabilityResponseDTO response = memberService.checkLoginId("hope_user");

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.isRestorable()).isTrue();
        assertThat(response.getMessage()).isEqualTo(MemberService.RESTORABLE_LOGIN_ID_MESSAGE);
    }

    // [추가 12/01 고은] 이메일 중복확인: 탈퇴 후 30일 이내 이메일 → 사용 가능(true) + 복구 안내
    @Test
    void checkEmailGuidesRestoreWithin30Days() {

        given(memberMapper.countByEmail("hope@example.com")).willReturn(1);
        given(memberMapper.countRestorableByEmail("hope@example.com")).willReturn(1);

        MemberAvailabilityResponseDTO response = memberService.checkEmail("hope@example.com");

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.isRestorable()).isTrue();
        assertThat(response.getMessage()).isEqualTo(MemberService.RESTORABLE_EMAIL_MESSAGE);
    }

    // [추가 12/01 고은] 탈퇴 회원이 아닌 중복(현재 회원)은 그대로 사용 불가 · 복구 안내 아님
    @Test
    void checkDuplicateOfActiveMemberIsNotRestorable() {

        given(memberMapper.countByEmail("hope@example.com")).willReturn(1);
        given(memberMapper.countRestorableByEmail("hope@example.com")).willReturn(0);

        MemberAvailabilityResponseDTO response = memberService.checkEmail("hope@example.com");

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.isRestorable()).isFalse();
        assertThat(response.getMessage()).isEqualTo("이미 가입된 이메일이에요");
    }

    // 아이디 중복확인: withdrawn_ · 형식 오류 → 400
    @Test
    void checkLoginIdRejectsRestrictedOrInvalid() {

        assertThatThrownBy(() -> memberService.checkLoginId("withdrawn_x"))
                .extracting("code")
                .isEqualTo("INVALID_LOGIN_ID");
        assertThatThrownBy(() -> memberService.checkLoginId("ab"))
                .extracting("code")
                .isEqualTo("VALIDATION");
    }

    // 이메일 중복확인: 사용 가능 · 형식 오류
    @Test
    void checkEmailReportsAvailabilityAndFormat() {

        given(memberMapper.countByEmail("new@example.com")).willReturn(0);

        assertThat(memberService.checkEmail("New@Example.com").isAvailable()).isTrue();
        assertThatThrownBy(() -> memberService.checkEmail("not-an-email"))
                .isInstanceOf(BusinessException.class)
                .hasMessage("이메일 형식을 확인해 주세요");
    }
}
