package com.hoperefund.member.dto;

import lombok.Getter;

/** 아이디 · 이메일 중복확인 응답. */
@Getter
public class MemberAvailabilityResponseDTO {

    private final boolean available; // true = 사용 가능
    private final String message; // 화면에 그대로 보여 줄 문구
    // [추가 12/01 고은] true = 탈퇴 후 30일 이내 회원의 아이디 · 이메일 → 같은 아이디 · 이메일로 가입하면 계정이 복구된다
    // (이때 available 도 true 로 보내야 화면이 가입 단계로 넘어갈 수 있다)
    private final boolean restorable;

    public MemberAvailabilityResponseDTO(boolean available, String message, boolean restorable) {
        this.available = available;
        this.message = message;
        this.restorable = restorable;
    }

    // [수정 12/01 고은] 기존 호출(2개 값)이 그대로 동작하도록 남긴 생성자 · 복구 대상이 아니면 false
    // 이유: restorable 칸이 늘면서 @AllArgsConstructor 가 3개짜리로 바뀌어, 기존 코드 · 테스트가 깨지지 않게 함
    public MemberAvailabilityResponseDTO(boolean available, String message) {
        this(available, message, false);
    }
}
