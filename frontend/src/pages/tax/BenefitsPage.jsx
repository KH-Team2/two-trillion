import { benefitStatus, fetchBenefits, PREPARE_DOCS } from '@/api/tax/benefit-service.js';
import { COMPANY_SIZE_OPTIONS, memberApi } from '@/api/member/member-api.js';
import { getTaxYear } from '@/utils/tax-year.js';
import React, { useEffect, useState } from 'react';
import { ArrowRight, FilePenLine, Info, CheckCircle2, Building2, Users } from 'lucide-react';
import { Btn, Tag } from '@/components/common/site-primitives.jsx';

// 청년 혜택 자격 진단 화면 (S-05 · F-03-02)
// 서버(GET /api/benefits/{taxYear})가 판정한 결과를 그대로 보여 줘요.
// 서버에 연결할 수 없으면 연결 실패 안내만 보여 줘요.
// [수정 11/23] 연결 실패 때 보여 주던 입력값 기준 체험 판정(benefitChecks · 'offline' 상태) 삭제
//   이유: 체험판 기능 삭제 결정
// [수정 11/30 · 이우진 · TT-211] 「나의 자격 정보」를 서버 회원정보(GET /api/members/me)로 표시 · 수정 버튼은 마이페이지로
//   이유: 판정은 서버 회원정보(MEMBER)로 하는데 화면은 브라우저 입력값을 보여 줘서, 같은 화면에서 값이 서로 달랐음
//     (예: 위에는 입사일 2023-03-01 · 아래 판정은 「입사일을 입력하면 진단할 수 있어요」)
//     정보 입력 화면에서 고친 입사일 · 회사 규모 · 군 복무는 브라우저에만 저장돼 판정이 바뀌지 않았음
const COMPANY_LABEL = Object.fromEntries(COMPANY_SIZE_OPTIONS);
const HOMELESS_LABEL = { Y: '예', N: '아니요' };

export default function BenefitsPage({
  data,
  normalInput,
  editProfile = () => {},
  loadBenefits = fetchBenefits,
  loadProfile = memberApi.getMyProfile,
}) {
  const taxYear = getTaxYear(data);
  const [state, setState] = useState({ status: 'loading' });
  // 판정에 쓰는 값과 같은 서버 회원정보 · null = 불러오는 중 · false = 불러오지 못함
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let alive = true; // 화면을 떠난 뒤 늦게 온 응답은 버려요
    Promise.resolve()
      .then(() => loadProfile())
      .then((value) => alive && setProfile(value || false))
      .catch(() => alive && setProfile(false));
    return () => {
      alive = false;
    };
  }, [loadProfile]);
  const shown = (value) =>
    profile === null ? '불러오는 중' : profile === false ? '불러오지 못함' : value || '입력 필요';

  useEffect(() => {
    let alive = true; // 화면을 떠난 뒤 늦게 온 응답은 버려요
    setState({ status: 'loading' });
    loadBenefits(taxYear)
      .then((result) => alive && setState({ status: 'ok', results: result.results }))
      .catch((error) => alive && setState({ status: 'error', error }));
    return () => {
      alive = false;
    };
  }, [taxYear, loadBenefits]);

  return (
    <>
      <div className="heading">
        <div>
          <div className="eyebrow">YOUNG & ELIGIBLE</div>
          <h1>청년의 가능성, 혜택으로 이어지도록</h1>
          <p>{taxYear}년 귀속 기준으로 나에게 맞는 혜택과 부족한 조건을 살펴보세요.</p>
        </div>
        <Btn secondary onClick={editProfile}>
          자격 정보 수정 <FilePenLine size={16} />
        </Btn>
      </div>
      <div className="benefit-hero">
        <div>
          <Tag tone="green">청년 특화 혜택</Tag>
          <h2>중소기업 취업자 소득세 감면</h2>
          <p>
            취업 당시 나이(군 복무 기간 제외)·회사 규모·취업 후 기간을 함께 확인해요.
            <br />
            입사일이나 회사 규모가 비어 있으면 판정할 수 없어요.
          </p>
        </div>
        <Building2 size={100} strokeWidth={1} />
      </div>
      <section className="card">
        <div className="card-heading">
          <h3>나의 자격 정보</h3>
          <Tag tone="amber">증빙 확인 필요</Tag>
        </div>
        <p className="muted">
          혜택 판정은 마이페이지에 저장된 아래 정보로 해요. 바꾸려면 [자격 정보 수정]을 눌러 주세요.
        </p>
        {profile === false && (
          <p className="muted">회원정보를 불러오지 못했어요. 마이페이지에서 확인해 주세요.</p>
        )}
        {[
          ['생년월일', '취업 당시 나이 계산에 써요', shown(profile?.birthDate)],
          ['입사일', '취업 당시 나이 · 감면 기간(5년) 계산', shown(profile?.hireDate)],
          [
            '군 복무 개월 수',
            '최대 6년까지 나이에서 빼요',
            shown(profile ? String(profile.militaryMonths ?? 0) + '개월' : ''),
          ],
          [
            '회사 규모',
            '중소기업 재직자만 감면 대상',
            shown(COMPANY_LABEL[profile?.companySize] || ''),
          ],
          [
            '무주택 세대주',
            '월세 세액공제 · 주택청약 소득공제 대상',
            shown(HOMELESS_LABEL[profile?.homelessHeadYn] || ''),
          ],
        ].map(([t, d, v]) => (
          <div className="benefit-row" key={t}>
            <span className="iconbox">
              <CheckCircle2 size={19} />
            </span>
            <div>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
            <span>{v}</span>
          </div>
        ))}
        <div className="notice">
          <Info size={16} />
          {state.status === 'ok'
            ? '마이페이지에 저장된 자격 정보로 판정했어요. 실제 적용은 증빙 서류를 내고 회사(원천징수의무자)가 확인해요.'
            : state.status === 'loading'
              ? '혜택 진단 결과를 불러오는 중이에요.'
              : state.error.message}
        </div>
        {state.status === 'error' && state.error.code === 'NOT_FOUND' && (
          <Btn secondary onClick={normalInput}>
            소득 정보 입력하기 <ArrowRight size={14} />
          </Btn>
        )}
      </section>
      <div className="two-col">
        {state.status === 'ok' &&
          state.results.map((item) => {
            const status = benefitStatus(item.eligible);
            const docs = PREPARE_DOCS[item.benefitCode];
            return (
              <section className="card" key={item.benefitCode}>
                <h3>{item.benefitName}</h3>
                <Tag tone={status.tone}>{status.label}</Tag>
                {item.reasons.length > 0 ? (
                  item.reasons.map((reason) => <p key={reason}>{reason}</p>)
                ) : (
                  <p>입력한 정보로는 조건을 모두 충족해요.</p>
                )}
                {item.sourceNote && <p className="muted">근거: {item.sourceNote}</p>}
                {docs && item.eligible !== false && (
                  <div className="muted">
                    <p>준비 서류 ({docs.note})</p>
                    <ul>
                      {docs.items.map((doc) => (
                        <li key={doc}>{doc}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            );
          })}
        <section className="card">
          <Users className="blue" />
          <h3>부양가족 기본공제</h3>
          <p className="muted">
            추가 입력 가족 {data.family}명 · 소득·연령·중복공제 요건을 확인하세요.
          </p>
          <Btn secondary onClick={normalInput}>
            내 정보 확인하기 <ArrowRight size={14} />
          </Btn>
        </section>
      </div>
    </>
  );
}
