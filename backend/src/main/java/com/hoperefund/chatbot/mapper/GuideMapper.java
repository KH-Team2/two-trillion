package com.hoperefund.chatbot.mapper;

import com.hoperefund.chatbot.dto.GuideInputDTO;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface GuideMapper {

    // 로그인 회원이 소유한 계산 결과의 추천 판단값 조회
    GuideInputDTO findGuideInput(
            @Param("memberId") long memberId, @Param("predictionId") long predictionId);

    // 해당 계산 결과에 저장된 추천 JSON 목록 조회
    List<String> findRecommendationContents(
            @Param("memberId") long memberId, @Param("predictionId") long predictionId);

    // 동일 계산 결과에 대한 추천 저장을 순서대로 처리하기 위한 행 잠금
    Long lockPrediction(@Param("memberId") long memberId, @Param("predictionId") long predictionId);

    // [추가 12/01 · F-09-02] 계산 결과 주인 회원번호 (없으면 null) · 본인 결과 확인에 실패했을 때만 부름
    // 로그인 회원과 다르면 남의 데이터 → ACCESS_LOG 에 DENIED 기록 (응답은 같은 404)
    Long findPredictionOwner(@Param("predictionId") long predictionId);

    // 추천 JSON 한 건 저장
    int insertRecommendation(
            @Param("memberId") long memberId,
            @Param("predictionId") long predictionId,
            @Param("content") String content,
            @Param("llmModel") String llmModel);
}
