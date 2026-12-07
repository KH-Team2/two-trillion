package com.hoperefund.consult.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import org.springframework.web.socket.messaging.SessionUnsubscribeEvent;

/** [추가 12/08 · 이우진 · TT-239] 상담사 접속 여부: 관리자 구독만 세고, 0 ↔ 1 이 바뀔 때만 방에 알림 */
class ConsultPresenceTest {

    private static final Principal ADMIN = login(1L, "ROLE_ADMIN");
    private static final Principal MEMBER = login(1002L, "ROLE_USER");

    private SimpMessagingTemplate template;
    private ConsultPresence presence;

    @BeforeEach
    void setUp() {
        template = mock(SimpMessagingTemplate.class);
        presence = new ConsultPresence(template);
    }

    private static Principal login(long memberId, String role) {
        return new UsernamePasswordAuthenticationToken(
                memberId, null, List.of(new SimpleGrantedAuthority(role)));
    }

    private static Message<byte[]> frame(
            StompCommand command, String session, String sub, String destination, Principal user) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(command);
        accessor.setSessionId(session);
        accessor.setSubscriptionId(sub);
        if (destination != null) {
            accessor.setDestination(destination);
        }
        accessor.setUser(user);
        return MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders());
    }

    private void subscribe(String session, String sub, String destination, Principal user) {
        presence.onSubscribe(
                new SessionSubscribeEvent(
                        this,
                        frame(StompCommand.SUBSCRIBE, session, sub, destination, user),
                        user));
    }

    private void unsubscribe(String session, String sub, Principal user) {
        presence.onUnsubscribe(
                new SessionUnsubscribeEvent(
                        this, frame(StompCommand.UNSUBSCRIBE, session, sub, null, user), user));
    }

    private void disconnect(String session, Principal user) {
        presence.onDisconnect(
                new SessionDisconnectEvent(
                        this,
                        frame(StompCommand.DISCONNECT, session, null, null, user),
                        session,
                        CloseStatus.NORMAL,
                        user));
    }

    // Object 로 돌려줌 (Map 이면 convertAndSend(payload, headers) 와 헷갈림)
    private static Object presenceOf(long roomId, boolean online) {
        return Map.of("type", "PRESENCE", "roomId", roomId, "adminOnline", online);
    }

    @Test
    @DisplayName("관리자가 방을 구독하면 접속 중 · 방에 adminOnline=true 를 한 번 보냄")
    void adminSubscribeMarksOnline() {
        subscribe("s1", "sub-0", "/sub/consult/12", ADMIN);

        assertThat(presence.isAdminOnline(12L)).isTrue();
        assertThat(presence.isAdminOnline(13L)).isFalse();
        verify(template).convertAndSend("/sub/consult/12", presenceOf(12L, true));
    }

    @Test
    @DisplayName("회원 구독 · 다른 주소 구독은 세지 않음")
    void ignoresMemberAndOtherTopics() {
        subscribe("s1", "sub-0", "/sub/consult/12", MEMBER);
        subscribe("s2", "sub-0", "/user/queue/errors", ADMIN);
        subscribe("s2", "sub-1", "/sub/consult/abc", ADMIN);

        assertThat(presence.isAdminOnline(12L)).isFalse();
        verify(template, never()).convertAndSend(anyString(), any(Object.class));
    }

    @Test
    @DisplayName("관리자 탭이 둘이면 마지막 탭이 나갈 때만 adminOnline=false")
    void offlineOnlyWhenLastAdminLeaves() {
        subscribe("s1", "sub-0", "/sub/consult/12", ADMIN);
        subscribe("s2", "sub-0", "/sub/consult/12", ADMIN);
        verify(template, times(1)).convertAndSend("/sub/consult/12", presenceOf(12L, true));

        unsubscribe("s1", "sub-0", ADMIN);
        assertThat(presence.isAdminOnline(12L)).isTrue();
        verify(template, never()).convertAndSend("/sub/consult/12", presenceOf(12L, false));

        disconnect("s2", ADMIN);
        assertThat(presence.isAdminOnline(12L)).isFalse();
        verify(template).convertAndSend("/sub/consult/12", presenceOf(12L, false));
    }

    @Test
    @DisplayName("연결이 끊기면 그 세션의 방을 모두 정리")
    void disconnectClearsAllRoomsOfSession() {
        subscribe("s1", "sub-0", "/sub/consult/12", ADMIN);
        subscribe("s1", "sub-1", "/sub/consult/13", ADMIN);

        disconnect("s1", ADMIN);

        assertThat(presence.isAdminOnline(12L)).isFalse();
        assertThat(presence.isAdminOnline(13L)).isFalse();
        verify(template).convertAndSend("/sub/consult/12", presenceOf(12L, false));
        verify(template).convertAndSend("/sub/consult/13", presenceOf(13L, false));
    }

    @Test
    @DisplayName("방 번호 읽기: 숫자만 · 0 이하 · 너무 긴 값은 null")
    void roomIdOf() {
        assertThat(ConsultPresence.roomIdOf("/sub/consult/12")).isEqualTo(12L);
        assertThat(ConsultPresence.roomIdOf("/sub/consult/0")).isNull();
        assertThat(ConsultPresence.roomIdOf("/sub/consult/")).isNull();
        assertThat(ConsultPresence.roomIdOf("/sub/consult/1x")).isNull();
        assertThat(ConsultPresence.roomIdOf("/sub/consult/1234567890123456789")).isNull();
        assertThat(ConsultPresence.roomIdOf(null)).isNull();
    }
}
