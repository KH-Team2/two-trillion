package com.hoperefund.consult.dto;

/** [추가 12/08 · 이우진 · TT-239] 상담사 접속 여부 (CONSULT-05) · 관리자가 지금 이 방을 보고 있으면 true */
public record ConsultPresenceDTO(boolean adminOnline) {}
