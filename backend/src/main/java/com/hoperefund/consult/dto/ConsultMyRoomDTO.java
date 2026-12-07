package com.hoperefund.consult.dto;

/**
 * [추가 12/08 · 이우진] 내 상담 방 확인 응답 (CONSULT-04) · 방이 없으면 roomId 가 null
 *
 * <p>CONSULT-01(ConsultRoomResponseDTO)과 달리 방을 만들지 않아서 「없음」을 나타낼 수 있게 Long 으로 둠
 */
public record ConsultMyRoomDTO(Long roomId) {}
