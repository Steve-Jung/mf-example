/**
 * 게시물 탭 하단 액션 버튼 — "게시물 등록".
 *
 * 기존 유일한 게시물 작성 진입점(스팟 모달의 "연필" 버튼, OceanDetailSheet.tsx handleRecord)은
 * 스팟 경계 폴리곤 안에서만 가능하다. 이 버튼은 게시물 탭에서 스팟 없이 "어디서나" 작성을
 * 시작하는 별도 진입점 — point/pid를 세팅하지 않고 nav=catchSnipe만 세팅해 CatchSnipeOverlay를
 * point-less 스나이핑 모드로 연다(경계 판정 없음 → 확인 버튼 항상 활성).
 *
 * Figma: kMtZps6wTFwunZL47hbvDy, node 1859-72775(Button/Bottom) / 1859-72535(Icon/Pen).
 */
import { useSearchParams } from '@modern-js/runtime/router';
import { APP_NAV_HEIGHT } from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';
import {
  buildOceanSearch,
  useOceanSheetParams,
} from '@/hooks/useOceanSheetParams';
import useRequireLogin from '@/hooks/useRequireLogin';
import usePostSubmitStore from '@/store/usePostSubmitStore';
import IcPen from '@/components/icon/IcPen';

export default function PostTabActionButton() {
  const { mapTab, nav, creg } = useOceanSheetParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { requireLogin } = useRequireLogin();
  const user = useAuthStore((s) => s.user);
  const isLoggedIn = !!user?.id;

  // PostSheet.tsx의 clog/clogs(게시물 상세/리스트 시트)는 useOceanSheetParams 스키마 밖이라
  // 동일하게 raw searchParams로 직접 읽는다(PostSheet.tsx:20-21과 동일 패턴).
  const clog = searchParams.get('clog');
  const clogs = searchParams.get('clogs');

  const isVisible =
    mapTab === 'post' && nav === null && creg === null && !clog && !clogs;

  if (!isVisible) return null;

  // 비로그인 시 시각적으로만 비활성화하고 클릭은 유지 — requireLogin()이 안내 토스트를 띄운다
  // (PointDetailSheetFrame.tsx 연필 버튼의 recordDisabled와 동일한 패턴).
  const handleClick = () => {
    if (!requireLogin()) return;
    // 스나이핑 진입 직전 상태를 캡처 — 등록 완료 후 정확히 여기로 복귀한다.
    usePostSubmitStore.getState().captureEntry(window.location.search);
    setSearchParams(
      (prev) =>
        new URLSearchParams(buildOceanSearch(prev, { nav: 'catchSnipe' })),
      { replace: false },
    );
  };

  return (
    // 지도 위에 투명하게 떠 있는 플로팅 버튼 — 흰 배경/보더 바가 아니다(그걸 넣으면 지도와
    // 분리된 별도 박스처럼 보임). 버튼 자체만 pointerEvents:auto, 래퍼는 통과시킨다.
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        // 앱 하단 네비 위에 뜨도록 리프트 — NaverMapContent.tsx의 네이버 로고/컨트롤과 동일 패턴.
        // APP_NAV_HEIGHT+safe-area는 네비 상단 끝까지, 거기서 24px 추가로 띄운다.
        bottom: `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 24px)`,
        zIndex: 50,
        maxWidth: '1024px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={!isLoggedIn}
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '6px',
          width: '175px',
          height: '48px',
          padding: '14px 32px',
          background: '#32008C',
          opacity: isLoggedIn ? 1 : 0.4,
          borderRadius: '4px',
          border: 'none',
          cursor: 'pointer',
        }}
      >
        <IcPen />
        <span
          style={{
            fontFamily: 'Pretendard',
            fontStyle: 'normal',
            fontWeight: 600,
            fontSize: '15px',
            lineHeight: '18px',
            letterSpacing: '-0.02em',
            color: '#FFFFFF',
          }}
        >
          게시물 등록
        </span>
      </button>
    </div>
  );
}
