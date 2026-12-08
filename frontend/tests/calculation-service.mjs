import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// 소득 저장 · 세액 계산 API 연결 검사 (서버 없이 가짜 fetch로 확인)
const dir = fs.mkdtempSync(path.join(process.cwd(), 'tests/.calculation-'));
try {
  await build({
    entryPoints: ['src/api/tax/calculation-service.js'],
    outfile: `${dir}/calculation.mjs`,
    platform: 'node',
    format: 'esm',
    bundle: true,
    logLevel: 'silent',
  });
  const { requestCalculation, saveAndCalculate } = await import(
    pathToFileURL(`${dir}/calculation.mjs`)
  );
  await build({
    entryPoints: ['src/api/tax/income-service.js'],
    outfile: `${dir}/income.mjs`,
    platform: 'node',
    format: 'esm',
    bundle: true,
    logLevel: 'silent',
  });
  const { incomeRequest, fetchIncome, incomeToInput, incomeDiffFromResult } = await import(
    pathToFileURL(`${dir}/income.mjs`)
  );
  // [수정 11/23] canUseDemo · demoFallbackAllowed(체험용 계산 대체 여부) 검사 삭제 · 이유: 체험판 기능 삭제로 함수가 없어짐

  const ok = {
    predictionId: 7,
    taxYear: 2025,
    totalSalary: 36000000,
    withheldTax: 1523000,
    taxableIncome: 20050000,
    calculatedTax: 1747500,
    decidedTax: 1087500,
    expectedRefund: 435500,
    details: [
      {
        typeCode: 'EARNED_DEDUCTION',
        typeName: '근로소득공제',
        kind: 'INCOME_DEDUCTION',
        baseAmount: 36000000,
        deductionAmount: 10650000,
        sourceNote: '국세청 신고안내',
      },
    ],
  };
  // 요청을 순서대로 기록하는 가짜 fetch
  // back 공통 봉투(ApiResponse) 모양으로 감싸요 · 테스트 데이터는 {error, message} / 결과 그대로 적고 여기서 변환
  const envelope = (status, body) =>
    status < 400
      ? { success: true, data: body, meta: null, error: null }
      : {
          success: false,
          data: null,
          meta: null,
          error: {
            code: body.error,
            message: body.message,
            ...(body.errorId ? { errorId: body.errorId } : {}),
          },
        };
  const fakeSeq =
    (responses, calls = []) =>
    async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body });
      const [status, body] = responses[calls.length - 1];
      return { ok: status < 400, status, json: async () => envelope(status, body) };
    };
  const input = {
    taxYear: 2025,
    salary: 36000000,
    paid: 1523000,
    nationalPension: 1620000,
    healthEmploymentInsurance: 1400000,
    family: 2,
    children: 1,
    rent: 500000,
    housingSaving: 1200000,
    pensionSaving: 3000000,
    irp: 1000000,
    sme: '아니요',
  };

  // 화면 값 → back 이름 (PUT은 모든 칸) · 연금저축 · IRP는 따로 · '확인 필요'는 N
  assert.deepEqual(incomeRequest(input), {
    totalSalary: 36000000,
    withheldTax: 1523000,
    nationalPension: 1620000,
    healthInsurance: 1400000,
    dependents: 2,
    children: 1,
    monthlyRent: 500000,
    housingSaving: 1200000,
    pensionSaving: 3000000,
    irpSaving: 1000000,
    smeReductionYn: 'N',
  });
  assert.equal(incomeRequest({ ...input, sme: '예' }).smeReductionYn, 'Y');
  assert.equal(incomeRequest({ ...input, sme: '미해당' }).smeReductionYn, 'N');
  // '확인 필요'는 N으로 바꾸지 않고 막음 (선택 안내)
  assert.throws(() => incomeRequest({ ...input, sme: '확인 필요' }), /감면 신청 여부/);
  // 필수 금액이 비었거나 음수면 0으로 바꾸지 않고 막음
  assert.throws(() => incomeRequest({ ...input, salary: undefined }), /총급여/);
  assert.throws(() => incomeRequest({ ...input, paid: -1 }), /기납부세액/);
  // 선택 금액이 비면 0 · 소수는 반올림
  const partial = incomeRequest({ salary: 30000000.4, paid: 0, sme: '아니요' });
  assert.equal(partial.totalSalary, 30000000);
  assert.equal(partial.irpSaving, 0);
  assert.equal(partial.dependents, 0);

  // 저장(PUT) → 계산(POST) 순서 · 주소 · 본문
  // [수정 12/01 고은] 소득 저장과 계산 사이에 자격 정보 저장이 들어감 (회원정보 읽기 GET → 저장 PUT)
  //   이유: 계산 서버가 회원정보(MEMBER)의 자격 정보로 계산 → 정보 입력 화면 값도 저장해야 계산에 쓰임
  const profile = {
    gender: 'F',
    militaryMonths: 12,
    hireDate: '2024-03-01',
    companySize: 'SME',
    homelessHeadYn: 'Y',
  };
  const calls = [];
  const result = await saveAndCalculate(input, {
    fetchImpl: fakeSeq(
      [
        [200, {}],
        [200, profile],
        [200, profile],
        [200, ok],
      ],
      calls,
    ),
    accessToken: 'header.payload.sig',
  });
  assert.equal(calls.length, 4);
  assert.equal(calls[0].url, '/api/incomes/2025');
  assert.equal(calls[0].method, 'PUT');
  assert.equal(calls[0].headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(calls[0].body).totalSalary, 36000000);
  // [추가 12/01 고은] 회원정보 읽기 → 저장 · 화면에 자격 정보 칸이 없으면 서버 값 그대로 5칸 모두 보냄
  assert.equal(calls[1].url, '/api/members/me');
  assert.equal(calls[1].method, 'GET');
  assert.equal(calls[2].url, '/api/members/me');
  assert.equal(calls[2].method, 'PUT');
  assert.deepEqual(JSON.parse(calls[2].body), profile);
  assert.equal(calls[3].url, '/api/calculations/2025');
  assert.equal(calls[3].method, 'POST');
  assert.equal(calls[3].body, undefined);
  assert.equal(calls[3].headers.Authorization, 'Bearer header.payload.sig'); // [수정 11/17] X-Member-Id → 로그인 토큰
  assert.equal(result.expectedRefund, 435500);
  assert.equal(result.predictionId, 7); // 저장된 결과 번호를 버리지 않음 (결과 이력 · 다시 열기용)
  assert.equal(result.details[0].typeCode, 'EARNED_DEDUCTION');

  // 저장이 실패하면 계산 요청을 보내지 않음 · 서버 문구 그대로
  const failCalls = [];
  await assert.rejects(
    saveAndCalculate(input, {
      fetchImpl: fakeSeq(
        [[400, { error: 'VALIDATION', message: '총급여를 입력해 주세요' }]],
        failCalls,
      ),
    }),
    (e) => e.code === 'VALIDATION' && e.message === '총급여를 입력해 주세요',
  );
  assert.equal(failCalls.length, 1);

  // 기준값 없는 연도 · 계산 서버 연결 불가는 코드 그대로
  await assert.rejects(
    requestCalculation(2025, {
      fetchImpl: fakeSeq([[400, { error: 'NO_CRITERIA', message: '2025년 기준값이 없어요' }]]),
    }),
    (e) => e.code === 'NO_CRITERIA',
  );
  await assert.rejects(
    requestCalculation(2025, {
      fetchImpl: fakeSeq([
        [
          503,
          {
            error: 'CALC_UNAVAILABLE',
            message: '계산 서버에 잠시 연결할 수 없어요',
            errorId: 'a3f9c2d1',
          },
        ],
      ]),
    }),
    // 서버 오류의 추적 번호는 문구 뒤에 붙어 사용자에게 보여요
    (e) =>
      e.code === 'CALC_UNAVAILABLE' &&
      e.errorId === 'a3f9c2d1' &&
      e.message === '계산 서버에 잠시 연결할 수 없어요 (오류 번호 a3f9c2d1)',
  );
  // 공통 봉투가 아닌 JSON(다른 서버 응답) → OFFLINE
  await assert.rejects(
    requestCalculation(2025, {
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ decidedTax: 1 }) }),
    }),
    (e) => e.code === 'OFFLINE',
  );
  // 서버 꺼짐(네트워크 오류 · JSON 아님) → OFFLINE
  await assert.rejects(
    requestCalculation(2025, {
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    }),
    (e) => e.code === 'OFFLINE',
  );
  await assert.rejects(
    requestCalculation(2025, {
      fetchImpl: async () => ({ ok: false, status: 502, json: async () => JSON.parse('<html>') }),
    }),
    (e) => e.code === 'OFFLINE',
  );
  // 응답에 숫자가 빠지면 임의로 채우지 않고 오류
  await assert.rejects(
    requestCalculation(2025, { fetchImpl: fakeSeq([[200, { ...ok, decidedTax: null }]]) }),
    /decidedTax/,
  );
  // 잘못된 연도 · 깨진 토큰(공백 · 줄바꿈)
  await assert.rejects(requestCalculation(1999), (e) => e.code === 'VALIDATION');
  const seenBad = [];
  await requestCalculation(2025, {
    fetchImpl: fakeSeq([[200, ok]], seenBad),
    accessToken: 'a b\r\nX-Admin: 1',
  });
  assert.equal(seenBad[0].headers.Authorization, undefined);
  // 소득 조회 (GET)
  const getCalls = [];
  await fetchIncome(2025, { fetchImpl: fakeSeq([[200, { taxYear: 2025 }]], getCalls) });
  assert.equal(getCalls[0].method, 'GET');
  assert.equal(getCalls[0].url, '/api/incomes/2025');

  // 서버 소득 → 화면 입력값 (시뮬레이션 출발값) · incomeRequest와 왕복하면 같은 값
  const saved = {
    taxYear: 2025,
    totalSalary: 36000000,
    withheldTax: 1523000,
    nationalPension: 1620000,
    healthInsurance: 1400000,
    dependents: 2,
    children: 1,
    monthlyRent: 500000,
    housingSaving: 1200000,
    pensionSaving: 3000000,
    irpSaving: 1000000,
    smeReductionYn: 'N',
  };
  const back = incomeToInput(saved);
  assert.equal(back.nationalPension, 1620000);
  assert.equal(back.healthEmploymentInsurance, 1400000);
  assert.equal(back.sme, '아니요');
  assert.equal(incomeToInput({ smeReductionYn: 'Y' }).sme, '예');
  const { taxYear, ...savedFields } = saved;
  assert.deepEqual(incomeRequest(back), savedFields);
  // 숫자가 아닌 칸은 넣지 않음 (화면 값 유지)
  assert.deepEqual(incomeToInput({ totalSalary: null, smeReductionYn: '확인 필요' }), {});

  // 저장된 소득 ↔ 마지막 계산 결과 비교 (시뮬레이션 시작 전 검사)
  const lastResult = {
    totalSalary: 36000000,
    withheldTax: 1000000,
    details: [
      { typeCode: 'NATIONAL_PENSION', baseAmount: 1620000 },
      { typeCode: 'HEALTH_INSURANCE', baseAmount: 1400000 },
    ],
  };
  const same = {
    totalSalary: 36000000,
    withheldTax: 1000000,
    nationalPension: 1620000,
    healthInsurance: 1400000,
  };
  assert.deepEqual(incomeDiffFromResult(same, lastResult), []);
  assert.deepEqual(
    incomeDiffFromResult({ ...same, totalSalary: 42000000, healthInsurance: 2060000 }, lastResult),
    ['총급여', '건강·고용보험'],
  );
  // 결과에 값이 없으면(예전 결과) 그 항목은 비교하지 않음
  assert.deepEqual(
    incomeDiffFromResult({ ...same, nationalPension: 1 }, { ...lastResult, details: [] }),
    [],
  );
  assert.deepEqual(incomeDiffFromResult(null, lastResult), []);

  console.log(
    'PASS: 소득 저장 · 세액 계산 API 연결 · 저장 후 계산 순서 · 오류 코드 · 연결 실패 · 응답 검사 · 저장 소득과 계산 결과 비교',
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
