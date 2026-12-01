package com.hoperefund.admin.service;

import com.hoperefund.admin.dto.AdminMemberRoleTargetDto;
import com.hoperefund.admin.dto.MaskedMemberResponseDto;
import com.hoperefund.admin.mapper.AdminMemberMapper;
import com.hoperefund.common.exception.BusinessException;
import com.hoperefund.common.exception.NotFoundException;
import com.hoperefund.common.mapper.AccessLogMapper;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j // [추가 11/23 고은] log.error(...)로 서버 기록을 남기려고 (F-21 · LoginService와 같은 방식)
@Service
@RequiredArgsConstructor
public class AdminMemberService {
    /* F-20 비즈니스 로직 및 예외 처리 */

    // [추가 11/23 고은] ACCESS_LOG.SCREEN에 남길 값 · 회원 목록 조회
    static final String LIST_SCREEN = "/api/admin/members";
    static final String RESULT_SUCCESS = "SUCCESS";

    // [추가 11/23 고은] DB 값 그대로 (CK_MEMBER_ROLE · CK_MEMBER_STATUS)
    static final String ROLE_ADMIN = "ADMIN";
    static final String ROLE_USER = "USER";
    static final String STATUS_WITHDRAWN = "WITHDRAWN";

    private final AdminMemberMapper adminMemberMapper;

    // [추가 11/23 고은] 공통 접근 기록 저장 매퍼 (로그인 · F-21과 같은 것)
    private final AccessLogMapper accessLogMapper;

    // [추가 12/01 고은] 권한 해제를 막을 대표 관리자 회원번호 (application.yml admin.protected-member-id · 탈퇴와 같은 값)
    // 이유: 이 회원은 탈퇴도 권한 해제도 못 하게 막아서 관리자가 항상 한 명 이상 남게 한다
    // final 이 아니라 생성자에 들어가지 않는다 → Spring 이 객체를 만든 뒤 설정값을 넣어 준다 (테스트는 기본값 1001)
    @Value("${admin.protected-member-id:1001}")
    private long protectedAdminId = 1001L;

    // 회원 목록 조회 (마스킹 적용 및 검색/필터 지원)
    // [수정 11/23 고은] ① page를 0부터 → 1부터 (팀 공통 PageMeta) · offset = (page - 1) * size
    //                   ② status(계정 상태) 조건 추가
    //                   ③ 읽기만 하니까 @Transactional(readOnly = true)
    @Transactional(readOnly = true)
    public List<MaskedMemberResponseDto> getMaskedMemberList(
            String keyword, String role, String status, int page, int size) {
        int offset = (page - 1) * size;
        return adminMemberMapper.selectMaskedMemberList(keyword, role, status, offset, size);
    }

    // [추가 11/23 고은] 검색 조건에 맞는 전체 회원 수 (화면의 「전체 N명 · 쪽 수」용)
    @Transactional(readOnly = true)
    public int countMembers(String keyword, String role, String status) {
        return adminMemberMapper.countMembers(keyword, role, status);
    }

    // [추가 11/23 고은] 관리자가 회원 목록을 본 것을 ACCESS_LOG에 남겨요 (명세 F-08-02 비고)
    @Transactional
    public void recordView(Long adminId, String ipAddress) {
        writeAccessLog(adminId, LIST_SCREEN, ipAddress);
    }

    // 회원 권한 변경 비즈니스 로직 및 예외 검증
    // [수정 11/23 고은] 예외를 팀 공통 예외로 바꾸고, 변경 기록(ACCESS_LOG)을 남겨요
    //   - IllegalArgumentException / IllegalStateException → NotFoundException(404) ·
    // BusinessException(409)
    //     이유: 공통 처리기(GlobalExceptionHandler)는 IllegalArgumentException을 500으로 보내요
    //           → 팀 공통 예외를 던져야 화면이 { success:false, error:{code, message} } 모양으로 받아요
    //   - ipAddress 매개변수 추가 · 이유: 명세 F-01-06 ④ 「변경 작업을 ACCESS_LOG에 기록」
    @Transactional
    public void updateMemberRole(
            Long targetMemberId, String newRole, Long currentAdminId, String ipAddress) {
        AdminMemberRoleTargetDto targetUser = adminMemberMapper.selectRoleTarget(targetMemberId);

        if (targetUser == null) {
            throw new NotFoundException("회원을 찾을 수 없어요");
        }

        // [추가 11/23 고은] 탈퇴 회원은 권한을 바꾸지 않아요
        //   이유: 탈퇴할 때 ROLE=USER로 내려요(명세 F-01-05 ①) → 탈퇴 회원을 관리자로 올리면 그 규칙이 깨져요
        //   ※ 명세에 없는 검사라 PR 리뷰에서 같이 정해요
        if (STATUS_WITHDRAWN.equals(targetUser.getStatus())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT, "WITHDRAWN_MEMBER", "탈퇴한 회원의 권한은 바꿀 수 없어요");
        }

        // [추가 11/23 고은] 이미 그 권한이면 바꿀 것이 없어요 · 이유: 아무것도 안 바뀌었는데 「변경 기록」이 남지 않게
        if (newRole.equals(targetUser.getRole())) {
            throw new BusinessException(HttpStatus.CONFLICT, "SAME_ROLE", "이미 그 권한이에요");
        }

        // 예외 1: 자기 자신의 관리자 권한 해제 시도 방지 (D-06 · 관리자 최소 1명)
        // [수정 11/23 고은] 같은 권한은 위에서 걸러서, 「대상이 나 + USER로」만 보면 돼요
        if (targetMemberId.equals(currentAdminId) && ROLE_USER.equals(newRole)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT, "SELF_DEMOTE", "자기 자신의 관리자 권한은 해제할 수 없어요");
        }

        // [추가 12/01 고은] 다른 관리자도 대표 관리자의 관리자 권한은 해제할 수 없어요 (관리자 최소 1명)
        //   대표 관리자가 자기 자신을 내리는 경우는 바로 위 SELF_DEMOTE에서 먼저 걸려요
        //   위 SAME_ROLE 검사를 지났으니 대상은 지금 ADMIN이고 USER로 내리려는 경우예요
        if (targetMemberId == protectedAdminId && ROLE_USER.equals(newRole)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT, "PROTECTED_ADMIN", "대표 관리자의 권한은 해제할 수 없어요");
        }

        // 예외 2: 성별 정보가 없는 관리자는 일반 회원(USER)으로 변경 불가 (10/28 · DB CK_MEMBER_GENDER_REQ)
        // [수정 11/23 고은] 문구를 명세 F-01-06 그대로 · 대상은 위 검사로 이미 ADMIN이에요
        if (ROLE_USER.equals(newRole)
                && (targetUser.getGender() == null || targetUser.getGender().trim().isEmpty())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT, "GENDER_REQUIRED", "성별이 없는 관리자는 일반 회원으로 바꿀 수 없어요");
        }

        adminMemberMapper.updateMemberRole(targetMemberId, newRole);

        // [추가 11/23 고은] 누가 · 어느 회원의 권한을 바꿨는지 · 예) /api/admin/members/1002/role
        writeAccessLog(currentAdminId, LIST_SCREEN + "/" + targetMemberId + "/role", ipAddress);
    }


    /**
     * [추가 11/23 고은] ACCESS_LOG에 관리자 접근 기록 1건 저장.
     *
     * <p>LOG_ID는 AccessLogMapper.xml의 SEQ_ACCESS_LOG.NEXTVAL로 생성함.
     * 기존 MAX(LOG_ID) + 1 방식의 번호 충돌 방지 재시도는 더 이상 필요하지 않음.
     *
     * <p>현재 AccessLogService.record()를 거치지 않고
     * AccessLogMapper.insertAccessLog()를 직접 호출함.
     *
     * <p>기존 DuplicateKeyException 재시도 코드는 유지하고 있으며,
     * 기록 저장에 실패하면 서버 로그를 남겨 관리자 기능이 중단되지 않도록 처리함.
     */
    private void writeAccessLog(Long adminId, String screen, String ipAddress) {
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                accessLogMapper.insertAccessLog(adminId, screen, ipAddress, RESULT_SUCCESS);
                return;
            } catch (DuplicateKeyException e) {
                if (attempt == 2) {
                    log.error("관리자 동작 기록 저장 실패 (번호 겹침) screen={}", screen, e);
                }
            } catch (DataAccessException e) {
                log.error("관리자 동작 기록 저장 실패 screen={}", screen, e);
                return;
            }
        }
    }
}
