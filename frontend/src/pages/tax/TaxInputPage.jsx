import React from 'react';
import TaxInfoForm from '@/pages/tax/TaxInfoForm.jsx';

// 일반 입력·시뮬레이션 모드에 맞는 기존 폼 상태를 연결합니다.
export default function TaxInputPage({
  data,
  onTaxYearChange,
  transactions,
  mode,
  session,
  upload,
  simTx,
  simUpload,
  simCardTotals,
  simCardMissing,
  formSeed,
  go,
  calculate,
  sim,
  notify, // [추가 12/03 고은] 토스트 알림 함수
}) {
  return (
    <TaxInfoForm
      onTaxYearChange={onTaxYearChange}
      key={formSeed + '-' + session?.id + '-' + JSON.stringify(mode === 'simulation' ? sim : data)}
      mode={mode}
      data={mode === 'simulation' ? sim : data}
      transactions={mode === 'simulation' ? simTx : transactions}
      upload={mode === 'simulation' ? simUpload : upload}
      spendTotals={mode === 'simulation' ? simCardTotals : null}
      spendTotalsMissing={mode === 'simulation' && simCardMissing}
      onSubmit={calculate}
      onCancel={() => go('dashboard')}
      // [추가 11/27 고은] 서버 로그인 회원인지 알려 줌 → 기본 정보(생년월일 · 성별 · 이메일)를 서버에서 불러옴 (TT-131)
      // !!값: 값을 true/false로 바꿈 (session이 없거나 server가 비어 있으면 false)
      serverMember={!!session?.server}
      // [추가 12/03 고은] 입력 중 임시 보관을 회원별로 나누기 위한 값
      draftOwner={session?.id}
      notify={notify} // [추가 12/03 고은]
    />
  );
}
