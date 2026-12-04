package com.hoperefund.member.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.hoperefund.common.exception.BusinessException;
import com.hoperefund.common.exception.GlobalExceptionHandler;
import com.hoperefund.member.dto.LoginRequestDTO;
import com.hoperefund.member.dto.LoginResponseDTO;
import com.hoperefund.member.dto.MemberAvailabilityResponseDTO;
import com.hoperefund.member.dto.MemberSignupResponseDTO;
import com.hoperefund.member.service.LoginService;
import com.hoperefund.member.service.MemberService;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * 회원가입 API 테스트
 * 요청 형식 검증(항목별 문구) · 성공 응답 · 업무 오류 응답 · 중복확인 API를 확인한다.
 */
@WebMvcTest(MemberController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class MemberControllerTest {

    private static final String URL = "/api/auth/members";
    private static final String EMAIL = "hope@example.com";

    @Autowired private MockMvc mockMvc;

    // JSON 본문으로 POST 요청
    private ResultActions postJson(String url, String body) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @MockitoBean private MemberService memberService;

    @MockitoBean private LoginService loginService;

    private static final String VALID_BODY =
            """
            {
              "loginId": "hope_user",
              "email": "hope@example.com",
              "password": "password123",
              "passwordConfirm": "password123",
              "birthDate": "2000-01-15",
              "gender": "F",
              "termsAgreed": true,
              "privacyAgreed": true,
              "financeAgreed": true,
              "termsVersion": "v1.0",
              "privacyVersion": "v1.0",
              "financeVersion": "v1.0",
              "verificationId": "verify-1"
            }
            """;

    // 정상 가입 요청 → 200 + 봉투, 명세 응답 필드 · 비밀번호 미포함
    @Test
    void signupReturns200() throws Exception {

        LocalDateTime createdAt = LocalDateTime.of(2026, 11, 10, 12, 0);
        MemberSignupResponseDTO response =
                new MemberSignupResponseDTO(1L, "hope_user", EMAIL, null, "USER", createdAt);
        given(memberService.signup(any())).willReturn(response);

        postJson(URL, VALID_BODY)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.memberId").value(1))
                .andExpect(jsonPath("$.data.loginId").value("hope_user"))
                .andExpect(jsonPath("$.data.email").value("hope@example.com"))
                .andExpect(jsonPath("$.data.role").value("USER"))
                .andExpect(jsonPath("$.data.createdAt").exists())
                .andExpect(jsonPath("$.data.password").doesNotExist());
    }

    // 금융 정보 저장 미동의 → 400 VALIDATION + 안내 문구, 서비스 호출 안 함
    @Test
    void missingFinanceAgreementReturns400() throws Exception {

        String body = VALID_BODY.replace("\"financeAgreed\": true", "\"financeAgreed\": false");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.message").value("소득·카드 내역 저장에 동의해야 가입할 수 있어요"));

        verify(memberService, never()).signup(any());
    }

    // 이용약관 미동의 → 400
    @Test
    void missingTermsAgreementReturns400() throws Exception {

        String body = VALID_BODY.replace("\"termsAgreed\": true", "\"termsAgreed\": false");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("이용약관에 동의해야 가입할 수 있어요"));
    }

    // 개인정보 미동의 → 400
    @Test
    void missingPrivacyAgreementReturns400() throws Exception {

        String body = VALID_BODY.replace("\"privacyAgreed\": true", "\"privacyAgreed\": false");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("개인정보 수집·이용에 동의해야 가입할 수 있어요"));
    }

    // 잘못된 이메일 형식 → 400 + 안내 문구
    @Test
    void invalidEmailReturns400() throws Exception {

        String body = VALID_BODY.replace("hope@example.com", "not-an-email");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.message").value("이메일 형식을 확인해 주세요"));
    }

    // 성별 미선택 → 400
    @Test
    void missingGenderReturns400() throws Exception {

        String body = VALID_BODY.replace("\"gender\": \"F\"", "\"gender\": \"\"");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("성별을 선택해 주세요"));
    }

    // 성별 값 범위 밖 → 400
    @Test
    void invalidGenderReturns400() throws Exception {

        String body = VALID_BODY.replace("\"gender\": \"F\"", "\"gender\": \"여성\"");

        postJson(URL, body)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION"));
    }

    // [수정 11/17] 「인증 번호표 누락 → 400」은 MemberServiceTest로 옮김 (설정으로 인증 검사를 켜고 끄게 되어 Service가 검사)

    // 중복 아이디 → 409, GlobalExceptionHandler 형식
    @Test
    void duplicateLoginIdReturns409() throws Exception {

        String message = "이미 사용 중인 아이디예요";
        BusinessException error =
                new BusinessException(HttpStatus.CONFLICT, "DUPLICATE_LOGIN_ID", message);
        given(memberService.signup(any())).willThrow(error);

        postJson(URL, VALID_BODY)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("DUPLICATE_LOGIN_ID"))
                .andExpect(jsonPath("$.error.message").value("이미 사용 중인 아이디예요"));
    }

    // 아이디 중복확인 → 200 {available, message}
    @Test
    void checkLoginIdReturnsAvailability() throws Exception {

        given(memberService.checkLoginId("hope_user"))
                .willReturn(new MemberAvailabilityResponseDTO(false, "이미 사용 중인 아이디예요"));

        mockMvc.perform(get(URL + "/availability").param("loginId", "hope_user"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.available").value(false))
                .andExpect(jsonPath("$.data.message").value("이미 사용 중인 아이디예요"));
    }

    // 이메일 중복확인 → 200
    @Test
    void checkEmailReturnsAvailability() throws Exception {

        given(memberService.checkEmail("hope@example.com"))
                .willReturn(new MemberAvailabilityResponseDTO(true, "사용 가능한 이메일이에요"));

        mockMvc.perform(get(URL + "/availability").param("email", "hope@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.available").value(true));
    }

    // [추가 12/01 고은] 탈퇴 후 30일 이내 아이디 → 200 · available true + restorable true
    @Test
    void checkLoginIdReturnsRestorable() throws Exception {

        given(memberService.checkLoginId("hope_user"))
                .willReturn(new MemberAvailabilityResponseDTO(true, "탈퇴 후 30일 이내예요", true));

        mockMvc.perform(get(URL + "/availability").param("loginId", "hope_user"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.available").value(true))
                .andExpect(jsonPath("$.data.restorable").value(true));
    }

    // 중복확인에 값이 없거나 둘 다 보내면 → 400
    @Test
    void checkAvailabilityNeedsExactlyOneParam() throws Exception {

        mockMvc.perform(get(URL + "/availability"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION"));

        mockMvc.perform(get(URL + "/availability").param("loginId", "a").param("email", "b"))
                .andExpect(status().isBadRequest());
    }

    // ---------- 로그인 (F-01-02) ----------

    private static final String LOGIN_URL = "/api/auth/login";

    // 로그인 성공 → 200 + 토큰 · 아이디 · 역할 (회원번호 · 비밀번호는 응답에 없음)
    @Test
    void loginReturns200WithToken() throws Exception {

        LocalDateTime expiresAt = LocalDateTime.of(2026, 11, 16, 12, 0);
        LoginResponseDTO response =
                new LoginResponseDTO("token-value", "Bearer", expiresAt, "hope_user", "USER");
        given(loginService.login(any(LoginRequestDTO.class), anyString())).willReturn(response);

        postJson(LOGIN_URL, "{\"loginId\": \"hope_user\", \"password\": \"password123\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("token-value"))
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.expiresAt").value("2026-11-16T12:00:00"))
                .andExpect(jsonPath("$.data.role").value("USER"))
                .andExpect(jsonPath("$.data.memberId").doesNotExist())
                .andExpect(jsonPath("$.data.password").doesNotExist());
    }

    // 아이디 · 비밀번호 빈 칸 → 400 VALIDATION (Service 호출 안 함)
    @Test
    void loginWithBlankFieldsReturns400() throws Exception {

        postJson(LOGIN_URL, "{\"loginId\": \"\", \"password\": \"password123\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.message").value("아이디를 입력해 주세요"));

        postJson(LOGIN_URL, "{\"loginId\": \"hope_user\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.message").value("비밀번호를 입력해 주세요"));

        verify(loginService, never()).login(any(), any());
    }

    // 로그인 실패 업무 오류 → 401 + 코드 그대로 (화면이 코드로 분기)
    @Test
    void loginFailureReturns401WithCode() throws Exception {

        String message = "아이디 또는 비밀번호가 맞지 않아요";
        BusinessException error =
                new BusinessException(HttpStatus.UNAUTHORIZED, "LOGIN_FAILED", message);
        given(loginService.login(any(LoginRequestDTO.class), anyString())).willThrow(error);

        postJson(LOGIN_URL, "{\"loginId\": \"hope_user\", \"password\": \"wrong-password\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("LOGIN_FAILED"))
                .andExpect(jsonPath("$.error.message").value("아이디 또는 비밀번호가 맞지 않아요"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }
}
