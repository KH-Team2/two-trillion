package com.hoperefund.common.exception;

/**
 * 찾는 데이터가 없을 때 (404). message는 화면에 그대로 보여 줄 한글 문구.
 *
 * <p>[추가 12/01 · F-09-02] 남의 데이터라서 404 인 경우는 {@link #othersData(String)} 로 만든다. 응답은 그냥 404 와 똑같고,
 * AccessLogFilter 가 ACCESS_LOG 에 DENIED 로 기록한다 (남의 데이터가 있는지 화면에는 알려 주지 않음).
 */
public class NotFoundException extends RuntimeException {

    private final boolean othersData; // 데이터는 있지만 다른 회원 것인지

    public NotFoundException(String message) {
        this(message, false);
    }

    private NotFoundException(String message, boolean othersData) {
        super(message);
        this.othersData = othersData;
    }

    /** 데이터는 있지만 다른 회원 것 (F-09-02) · 응답은 같은 404 · 기록은 DENIED */
    public static NotFoundException othersData(String message) {
        return new NotFoundException(message, true);
    }

    public boolean isOthersData() {
        return othersData;
    }
}
