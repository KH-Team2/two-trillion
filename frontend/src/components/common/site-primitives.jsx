import React from 'react';
import {
  LayoutDashboard,
  FilePenLine,
  BadgeCheck,
  ChartNoAxesCombined,
  UserRound,
  Headphones,
} from 'lucide-react';
import { categories } from '@/api/tax/services.js';

// 원본의 공통 로고·버튼·태그·입력 틀·차트와 메뉴 상수입니다.
export const money = (n) => n.toLocaleString('ko-KR');

export const nav = [
  ['dashboard', '대시보드', LayoutDashboard],
  ['input', '정보 입력', FilePenLine],
  ['benefits', '청년 혜택 자격진단', BadgeCheck],
  ['stats', '그룹 통계', ChartNoAxesCombined],
  ['profile', '마이페이지', UserRound],
  ['support', '고객센터', Headphones],
];

export const steps = ['기본 정보', '소득 정보', '지출 정보', '부양가족', '주거 정보', '공제·감면'];

export const colors = ['#2767f5', '#79a5ff', '#58c3ae', '#b09aec', '#d7dfec'];

export function Logo() {
  return (
    <span className="logo">
      {/* [수정] 이파리 2장(<i /> 두 개를 CSS로 그린 모양) → 새싹 그림(SVG)으로 교체 (파비콘 후보 ②와 같은 모양)
          - svg: 점·선 좌표로 그리는 그림 형식. 크게 키워도 깨지지 않는다.
          - currentColor: 그림 색을 CSS의 color 값(.leafmark → 파랑)에서 가져온다는 뜻
          - aria-hidden: 화면 낭독기가 그림은 건너뛰고 「희망환급」 글자만 읽게 함
          - className="leafmark"는 그대로 둬서, 결과 카드·푸터에서 작게 줄이는 기존 CSS가 계속 적용됨 */}
      <svg className="leafmark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {/* 줄기 */}
        <path d="M12 12.2v8.3" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        {/* 왼쪽 잎 */}
        <path d="M11.2 12.6C6 12.6 2.6 9.4 2.8 3.6 8 3.6 11.4 6.8 11.2 12.6Z" fill="currentColor" />
        {/* 오른쪽 잎 */}
        <path
          d="M12.8 12.6C18 12.6 21.4 9.4 21.2 3.6 16 3.6 12.6 6.8 12.8 12.6Z"
          fill="currentColor"
        />
      </svg>
      희망환급<span className="logo-dot">.</span>
    </span>
  );
}

export function Btn({ children, onClick, secondary = false, ...props }) {
  return (
    <button
      {...props}
      onClick={onClick}
      className={(secondary ? 'btn secondary' : 'btn') + ' ' + (props.className || '')}
    >
      {children}
    </button>
  );
}

export function Tag({ children, tone = 'blue' }) {
  return <span className={'tag ' + tone}>{children}</span>;
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function MiniChart() {
  return (
    <div className="minichart">
      {[36, 46, 40, 61, 49, 63, 53, 71, 62, 80, 66, 91].map((h, i) => (
        <div
          key={i}
          style={{
            height: h + '%',
          }}
        >
          <span>{i + 1}월</span>
        </div>
      ))}
    </div>
  );
}

export function Donut({ transactions }) {
  const sums = categories.map((c) =>
    transactions.filter((t) => t.category === c).reduce((a, t) => a + t.amount, 0),
  );
  const total = sums.reduce((a, b) => a + b, 0);
  let pct = 0;
  const gradient = sums
    .map((v, i) => {
      const start = pct;
      pct += total ? (v / total) * 100 : 0;
      return `${colors[i]} ${start}% ${pct}%`;
    })
    .join(',');
  return (
    <div className="donut-layout">
      <div
        className="donut"
        style={{
          background: `conic-gradient(${gradient})`,
        }}
      >
        <div>
          <small>전체 지출</small>
          <b>{money(total)}</b>
          <small>원</small>
        </div>
      </div>
      <div className="legend">
        {categories.map((c, i) => (
          <div key={c}>
            <span>
              <i
                style={{
                  background: colors[i],
                }}
              />
              {c}
            </span>
            <b>
              {money(sums[i])}
              <small>원</small>
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
