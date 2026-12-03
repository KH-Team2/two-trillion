import React from 'react';
import { Logo } from '@/components/common/site-primitives.jsx';

// 기존 상단바의 구조·버튼·알림 상태를 유지합니다.
// [수정 12/03 이우진 · TT-225] loggedIn: 로그인했으면 「로그인」 대신 「대시보드」 (App.jsx 가 전달)
export default function PublicHeader({ go, loggedIn = false }) {
  return (
    <header className="public-header">
      <button className="bare" onClick={() => go('home')}>
        <Logo />
      </button>
      <nav>
        <a href="#features">서비스 소개</a>
        <a href="#how">이용 방법</a>
        {/* [수정 11/23] 「고객센터」 버튼 삭제 · 이유: 체험판 삭제로 로그인 전에는 홈 · 로그인 · 회원가입만 쓸 수 있어요 */}
      </nav>
      <div>
        {loggedIn ? (
          <button className="text-btn" onClick={() => go('dashboard')}>
            대시보드
          </button>
        ) : (
          <button className="text-btn" onClick={() => go('login')}>
            로그인
          </button>
        )}
      </div>
    </header>
  );
}
