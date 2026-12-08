// [추가 12/08 · 이우진 · TT-248] 화면 이름 ↔ 주소 (react-router-dom · 해시 라우팅 대신)
// 화면 이름(page)은 예전 해시(#dashboard)와 같은 이름을 그대로 써요 → 화면 · 컴포넌트의 go('dashboard') 는 그대로
//   home → /  ·  dashboard → /dashboard  ·  input → /input ...
// 서버 배포: 주소에 # 이 없어서 새로고침하면 서버가 index.html 을 돌려줘야 해요
//   (vite dev · preview 는 기본으로 · 시연용 nginx 는 frontend/docker/nginx.conf 의 try_files)

/** 주소 → 화면 이름 (/ → home · /dashboard → dashboard · 끝의 / 는 무시) */
export function pageFromPath(pathname) {
  const name = String(pathname || '/').replace(/^\/+|\/+$/g, '');
  return name || 'home';
}

/** 화면 이름 → 주소 (home → /) */
export function pathOf(page) {
  return page === 'home' ? '/' : `/${page}`;
}

// 홈 화면 안의 이동용 앵커 (#features · #how) · 화면 이름이 아님
const LANDING_ANCHORS = ['features', 'how'];

/**
 * 예전 해시 주소(/#dashboard · 즐겨찾기 · 알림 링크) → 새 주소 (/dashboard) · 바꿀 것이 없으면 null
 * 홈 화면 앵커(#features · #how)는 그대로 둬요
 */
export function legacyHashPath(pathname, hash) {
  const name = String(hash || '').replace(/^#\/?/, '');
  if (pageFromPath(pathname) !== 'home' || !name || LANDING_ANCHORS.includes(name)) return null;
  return pathOf(name);
}
