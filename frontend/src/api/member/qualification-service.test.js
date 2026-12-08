// [추가 12/01 고은] qualification-service.js 테스트: 서버 회원정보 ↔ 정보 입력 화면 자격 정보 변환
// 실행: node src/api/qualification-service.test.js (npm test에 포함)
// assert.deepEqual(실제, 기대): 두 값의 모양 · 내용이 같지 않으면 오류를 내고 멈춤
import assert from 'node:assert/strict';
import { qualificationRequest, qualificationToInput } from './qualification-service.js';

const server = {
  gender: 'F',
  militaryMonths: 0,
  hireDate: '2024-03-01',
  companySize: 'SME',
  homelessHeadYn: 'Y',
};

// 서버 → 화면: 코드 → 한글 · Y → 「무주택」 + 「예」 · 입사일 칸 이름 employed
assert.deepEqual(qualificationToInput(server), {
  companySize: '중소기업',
  housing: '무주택',
  headOfHousehold: '예',
  militaryMonths: 0,
  employed: '2024-03-01',
});

// 서버 값이 비어 있으면: 회사 규모 「확인 필요」 · 입사일은 화면 값 그대로(칸을 넣지 않음) · 무주택도 그대로
assert.deepEqual(
  qualificationToInput({ gender: null, militaryMonths: 0, hireDate: null, companySize: null }),
  { companySize: '확인 필요', militaryMonths: 0 },
);
assert.deepEqual(qualificationToInput(null), {});

// 화면 → 서버: 화면에서 고친 값으로 5칸 모두 · 성별은 서버 값 그대로
assert.deepEqual(
  qualificationRequest(
    {
      gender: '남성', // 읽기 전용 칸이라 쓰지 않음
      militaryMonths: 18,
      employed: '2025-01-02',
      companySize: '대기업',
      housing: '주택 보유',
      headOfHousehold: '예',
    },
    server,
  ),
  {
    gender: 'F',
    militaryMonths: 18,
    hireDate: '2025-01-02',
    companySize: 'LARGE',
    homelessHeadYn: 'N',
  },
);

// 화면에서 정하지 않은 칸(입사일 빈칸 · 「확인 필요」)은 서버 값 유지
assert.deepEqual(
  qualificationRequest(
    {
      militaryMonths: 0,
      employed: '',
      companySize: '확인 필요',
      housing: '무주택',
      headOfHousehold: '확인 필요',
    },
    server,
  ),
  {
    gender: 'F',
    militaryMonths: 0,
    hireDate: '2024-03-01',
    companySize: 'SME',
    homelessHeadYn: 'Y',
  },
);

// 서버도 비어 있으면 빈 값('') → 저장 요청에서 null (member-api toProfileRequest)
assert.deepEqual(
  qualificationRequest(
    { militaryMonths: 0, employed: '', companySize: '확인 필요', headOfHousehold: '아니요' },
    { gender: 'M', militaryMonths: 0, hireDate: null, companySize: null, homelessHeadYn: 'Y' },
  ),
  { gender: 'M', militaryMonths: 0, hireDate: '', companySize: '', homelessHeadYn: 'N' },
);

console.log(
  'PASS: qualification-service.js 서버 → 화면 변환 · 화면 → 서버 변환 · 정하지 않은 칸은 서버 값 유지',
);
