package com.hoperefund.common.exception;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.hoperefund.common.filter.AccessLogFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * 공통 API 오류 응답 테스트
 * 400, 404, 500 오류가 공통 봉투(ApiResponse) 형식으로 반환되는지 확인한다. errorId는 500에만 있다.
 * TODO: 인증·권한(Spring Security) 구현 후 401 · 403 테스트 추가
 */
@WebMvcTest(TestErrorController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class GlobalExceptionHandlerTest {

    @Autowired private MockMvc mockMvc;

    // 잘못된 JSON 요청 테스트
    @Test
    void invalidJsonReturns400() throws Exception {

        mockMvc.perform(
                        post("/api/test-errors/json")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{invalid-json}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.message").exists());
    }

    // 존재하지 않는 API 요청 테스트
    @Test
    void unknownApiReturns404() throws Exception {

        mockMvc.perform(get("/api/not-existing"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.error.message").exists())
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // [추가 12/01 · F-09-02] 그냥 없는 데이터 → 404 · 남의 데이터 표시 없음
    @Test
    void notFoundDataReturns404WithoutMark() throws Exception {

        mockMvc.perform(get("/api/test-errors/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.error.message").value("테스트 데이터를 찾을 수 없어요"))
                .andExpect(request().attribute(AccessLogFilter.OTHERS_DATA, nullValue()));
    }

    // [추가 12/01 · F-09-02] 남의 데이터 → 응답은 그냥 없는 404 와 똑같고, 요청에만 표시 (AccessLogFilter 가 DENIED 기록)
    @Test
    void othersDataReturnsSame404AndMarksRequest() throws Exception {

        mockMvc.perform(get("/api/test-errors/others-data"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.error.message").value("테스트 데이터를 찾을 수 없어요"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist())
                .andExpect(request().attribute(AccessLogFilter.OTHERS_DATA, Boolean.TRUE));
    }

    // 업무 오류 테스트 (서비스가 정한 상태 코드 · 오류 코드 · 문구)
    @Test
    void businessErrorReturnsGivenStatus() throws Exception {

        mockMvc.perform(get("/api/test-errors/business"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("TEST_CONFLICT"))
                .andExpect(jsonPath("$.error.message").value("테스트 업무 오류"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 업무 오류가 서버 쪽 상태(500)면 원인 문구는 숨기고 SERVER_ERROR + errorId
    @Test
    void businessError5xxHidesMessage() throws Exception {

        mockMvc.perform(get("/api/test-errors/business-server"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error.code").value("SERVER_ERROR"))
                .andExpect(jsonPath("$.error.message").value("잠시 후 다시 시도해 주세요."))
                .andExpect(jsonPath("$.error.errorId").isString());
    }

    // 예상하지 못한 서버 오류 테스트
    @Test
    void unexpectedErrorReturns500() throws Exception {

        mockMvc.perform(get("/api/test-errors/server"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("SERVER_ERROR"))
                .andExpect(jsonPath("$.error.message").exists())
                .andExpect(jsonPath("$.error.errorId").isString());
    }

    // 필수 쿼리 값 없이 호출 → 500이 아니라 400
    @Test
    void missingRequiredParamReturns400() throws Exception {

        mockMvc.perform(get("/api/test-errors/param"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 쿼리 값이 검증 규칙에 걸림 (page는 1 이상) → 500이 아니라 400
    @Test
    void invalidParamValueReturns400() throws Exception {

        mockMvc.perform(get("/api/test-errors/page").param("page", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 업로드 요청에 파일이 없음 → 500이 아니라 400
    @Test
    void missingUploadFileReturns400() throws Exception {

        mockMvc.perform(multipart("/api/test-errors/upload"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 업로드 파일 크기 초과 → 500이 아니라 413
    @Test
    void uploadTooLargeReturns413() throws Exception {

        mockMvc.perform(post("/api/test-errors/too-large"))
                .andExpect(status().is(413))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("PAYLOAD_TOO_LARGE"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 상태 코드를 직접 정해 던진 예외(ResponseStatusException) → 500이 아니라 정한 상태(403) 그대로
    @Test
    void responseStatusExceptionKeepsStatus() throws Exception {

        mockMvc.perform(get("/api/test-errors/status"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.error.message").value("권한이 없어요"))
                .andExpect(jsonPath("$.error.errorId").doesNotExist());
    }

    // 직접 정한 상태가 서버 쪽 오류(502)면 원인 문구는 숨기고 errorId를 붙인다
    @Test
    void responseStatusException5xxHidesReason() throws Exception {

        mockMvc.perform(get("/api/test-errors/status-server"))
                .andExpect(status().is(502))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("SERVER_ERROR"))
                .andExpect(jsonPath("$.error.message").value("잠시 후 다시 시도해 주세요."))
                .andExpect(jsonPath("$.error.errorId").exists());
    }
}
