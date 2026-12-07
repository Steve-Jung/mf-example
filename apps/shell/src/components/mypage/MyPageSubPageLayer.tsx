import type { ComponentType } from 'react';
import ProfilePage from './profile/ProfilePage';
import ProfileNicknamePage from './profile/ProfileNicknamePage';
import ProfileEmailPage from './profile/ProfileEmailPage';
import ProfileIntroductionPage from './profile/ProfileIntroductionPage';
import PhoneChangePage from './profile/phone/PhoneChangePage';
import WithdrawPage from './withdraw/WithdrawPage';
import WithdrawDonePage from './withdraw/WithdrawDonePage';
import { SlideLayerStack } from '../SlideLayerStack';

// 하위 페이지 추가 = 여기 한 줄 + 페이지 컴포넌트. 2단 이상은 부모 키도 등록해야 조상 레이어가 함께 렌더된다.
// `:name` 세그먼트는 아무 값이나 받는다 — 값은 각 페이지가 pathname에서 직접 읽는다.
const SUB_PAGES: Record<string, ComponentType> = {
  profile: ProfilePage,
  'profile/nickname': ProfileNicknamePage,
  'profile/email': ProfileEmailPage,
  'profile/introduction': ProfileIntroductionPage,
  'profile/phone': PhoneChangePage,
  withdraw: WithdrawPage,
  'withdraw/done': WithdrawDonePage,
};

// 이 페이지가 스택 최상단인 채로 빠지면 퇴장 이유와 무관하게 슬라이드 대신 페이드로 물러난다
const FADE_EXIT_PAGES = new Set([
  'withdraw/done',
]);

const SUB_PAGE_PATTERNS = Object.keys(SUB_PAGES).map((key) => ({
  key,
  segments: key.split('/'),
}));

// 정적 키가 동적 키를 이겨야 `reservations/:uuid`가 형제 정적 경로를 삼키지 않는다
function matchSubPageKey(segments: string[]): string | null {
  let dynamicMatch: string | null = null;

  for (const pattern of SUB_PAGE_PATTERNS) {
    if (pattern.segments.length !== segments.length) continue;

    let hasDynamic = false;
    let matched = true;
    for (let i = 0; i < segments.length; i += 1) {
      const expected = pattern.segments[i];
      if (expected.startsWith(':')) {
        hasDynamic = true;
        continue;
      }
      if (expected !== segments[i]) {
        matched = false;
        break;
      }
    }
    if (!matched) continue;
    if (!hasDynamic) return pattern.key;
    dynamicMatch = dynamicMatch ?? pattern.key;
  }

  return dynamicMatch;
}

// 레이어 identity는 실경로가 아니라 패턴 키다 — uuid가 바뀌어도 재마운트되지 않아야 한다
function subPageStackOf(pathname: string): string[] {
  if (!pathname.startsWith('/mypage/')) return [];
  const segments = pathname.slice('/mypage/'.length).split('/').filter(Boolean);
  const stack: string[] = [];
  for (let depth = 1; depth <= segments.length; depth += 1) {
    const key = matchSubPageKey(segments.slice(0, depth));
    if (!key) break;
    stack.push(key);
  }
  return stack;
}

function isInsideMyPage(pathname: string) {
  return pathname === '/mypage' || pathname.startsWith('/mypage/');
}

// 마이페이지 메인 위를 덮는 하위 페이지 레이어 스택.
// 내부 이동만 슬라이드하고, 외부 직접 진입은 오버레이 원형 확장이 트랜지션을 맡는다.
export function MyPageSubPageLayer() {
  return (
    <SlideLayerStack
      pages={SUB_PAGES}
      stackOf={subPageStackOf}
      isInside={isInsideMyPage}
      isRoot={(pathname) => pathname === '/mypage'}
      fadeExitPages={FADE_EXIT_PAGES}
    />
  );
}
