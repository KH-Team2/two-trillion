package com.hoperefund.consult.service;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import org.springframework.web.socket.messaging.SessionUnsubscribeEvent;

/**
 * [추가 12/08 · 이우진 · TT-239] 상담사(관리자)가 지금 상담 방을 보고 있는지 (발표 후 개선 메모 1번)
 *
 * <p>회원 화면의 「연결됨」은 서버(WebSocket) 연결 상태라 상담사가 들어온 것으로 착각할 수 있었음 → 관리자가 그 방을 구독 중일 때만
 * 「상담사가 연결되었어요」로 보이게, 관리자 구독이 생기거나 없어질 때 방에 PRESENCE 메시지를 보냄
 *
 * <ul>
 *   <li>관리자 구독만 셈 (「세션 · 구독 번호」 → 방 번호) · 관리자 여럿 · 탭 여럿이면 하나라도 있으면 접속 중
 *   <li>구독 이벤트는 StompAuthChannelInterceptor 검사를 통과한 구독에만 생김 (막힌 구독은 세지 않음)
 *   <li>서버 메모리에만 둠 (서버 1대 기준 · 재시작하면 비고, 관리자 화면이 다시 연결되며 다시 셈)
 *   <li>보내는 모양: {"type": "PRESENCE", "roomId": 12, "adminOnline": true} (메시지에는 type 이 없어서 화면이 구분)
 * </ul>
 */
@Component
public class ConsultPresence {

    static final String ROOM_TOPIC_PREFIX = "/sub/consult/";
    static final String TYPE = "PRESENCE";

    private final SimpMessagingTemplate messagingTemplate;
    private final Map<String, Long> adminSubscriptions = new ConcurrentHashMap<>();

    public ConsultPresence(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    /** 지금 이 방을 보고 있는 관리자가 있는지 */
    public boolean isAdminOnline(long roomId) {
        return adminSubscriptions.containsValue(roomId);
    }

    @EventListener
    public void onSubscribe(SessionSubscribeEvent event) {
        if (!isAdmin(event.getUser())) {
            return;
        }
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Long roomId = roomIdOf(accessor.getDestination());
        if (roomId == null) {
            return;
        }
        boolean wasOnline = isAdminOnline(roomId);
        adminSubscriptions.put(key(accessor.getSessionId(), accessor.getSubscriptionId()), roomId);
        if (!wasOnline) {
            broadcast(roomId, true);
        }
    }

    @EventListener
    public void onUnsubscribe(SessionUnsubscribeEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Long roomId =
                adminSubscriptions.remove(
                        key(accessor.getSessionId(), accessor.getSubscriptionId()));
        if (roomId != null && !isAdminOnline(roomId)) {
            broadcast(roomId, false);
        }
    }

    // 탭을 닫거나 연결이 끊기면 그 세션의 구독을 모두 지움
    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        String prefix = event.getSessionId() + ":";
        List<Long> rooms = new ArrayList<>();
        adminSubscriptions
                .entrySet()
                .removeIf(
                        entry -> {
                            if (entry.getKey().startsWith(prefix)) {
                                rooms.add(entry.getValue());
                                return true;
                            }
                            return false;
                        });
        rooms.stream()
                .distinct()
                .filter(roomId -> !isAdminOnline(roomId))
                .forEach(roomId -> broadcast(roomId, false));
    }

    private void broadcast(long roomId, boolean adminOnline) {
        // Map 을 그대로 넘기면 convertAndSend(payload, headers) 와 헷갈려서 Object 로 받아 넘김
        Object payload = Map.of("type", TYPE, "roomId", roomId, "adminOnline", adminOnline);
        messagingTemplate.convertAndSend(ROOM_TOPIC_PREFIX + roomId, payload);
    }

    private static boolean isAdmin(Principal principal) {
        if (principal == null) {
            return false;
        }
        try {
            return ConsultUser.from(principal).admin();
        } catch (RuntimeException e) {
            return false;
        }
    }

    private static String key(String sessionId, String subscriptionId) {
        return sessionId + ":" + subscriptionId;
    }

    // /sub/consult/12 → 12 · 형식이 다르면 null (StompAuthChannelInterceptor 와 같은 규칙)
    static Long roomIdOf(String destination) {
        if (destination == null || !destination.startsWith(ROOM_TOPIC_PREFIX)) {
            return null;
        }
        String value = destination.substring(ROOM_TOPIC_PREFIX.length());
        if (value.isEmpty()
                || value.length() > 18
                || !value.chars().allMatch(c -> c >= '0' && c <= '9')) {
            return null;
        }
        long roomId = Long.parseLong(value);
        return roomId > 0 ? roomId : null;
    }
}
