/**
 * CatchSnipeOverlay — 게시물 등록 스나이핑 모드 DOM 오버레이.
 *
 * nav==='catchSnipe'일 때만 렌더.
 * 화면 중앙에 스나이핑 핀을 고정 표시하고,
 * 핀 바로 위에 경계 안/밖 안내 pill을 상시 노출하며,
 * 하단에 "취소 / 확인" 바를 보여준다.
 * 경계(폴리곤) 밖이면 확인 버튼을 비활성화한다.
 *
 * 핀은 뷰포트 중앙이 아니라 "지도 컨테이너의 중심"에 그린다.
 * 판정(useCatchSnipe)과 등록 좌표가 모두 map.getCenter() 기준인데,
 * 지도 컨테이너는 상단 헤더만큼 뷰포트보다 아래에서 시작하므로
 * 뷰포트 중앙에 그리면 실제 판정 지점과 헤더 높이의 절반만큼 어긋난다.
 */
import { useEffect, useRef, useState } from 'react';
import {
  buildOceanSearch,
  useOceanSheetParams,
} from '@/hooks/useOceanSheetParams';
import useMapStore from '@/store/useMapStore';
import { useSearchParams } from '@modern-js/runtime/router';

// 이전 크로스헤어 디자인 — 신규 SnipePin으로 교체되어 현재 미사용이지만
// 롤백 대비 의도적으로 보존한다 (삭제 금지).
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function CrosshairPin() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* 흰색 외곽 레이어 — 십자선 + 링 + 중앙점 */}
      <line
        x1="22"
        y1="2"
        x2="22"
        y2="14"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1="22"
        y1="30"
        x2="22"
        y2="42"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1="2"
        y1="22"
        x2="14"
        y2="22"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1="30"
        y1="22"
        x2="42"
        y2="22"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* 파란색 십자선 */}
      <line
        x1="22"
        y1="2"
        x2="22"
        y2="14"
        stroke="#0041FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="22"
        y1="30"
        x2="22"
        y2="42"
        stroke="#0041FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="2"
        y1="22"
        x2="14"
        y2="22"
        stroke="#0041FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="30"
        y1="22"
        x2="42"
        y2="22"
        stroke="#0041FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* 파란 링 — 흰 테두리는 바깥쪽 원으로, 내부 투명 */}
      <circle
        cx="22"
        cy="22"
        r="7.5"
        fill="none"
        stroke="white"
        strokeWidth="2.5"
      />
      <circle
        cx="22"
        cy="22"
        r="7"
        fill="none"
        stroke="#0041FF"
        strokeWidth="1.5"
      />
      {/* 중앙 파란 점 — 흰색 테두리 포함 */}
      <circle cx="22" cy="22" r="2" fill="#0041FF" />
    </svg>
  );
}

interface SnipePinProps {
  /** 핀 중앙 흰 원을 투명하게 표시 (기본값 false: 흰색 유지) */
  transparentCenter?: boolean;
}

// 지도 마커 핀 모양 — 최하단 중앙(뾰족한 끝)이 실제 좌표(map.getCenter())를 가리킨다.
function SnipePin({ transparentCenter = false }: SnipePinProps) {
  return (
    <svg
      width="30"
      height="48"
      viewBox="0 0 30 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15.0001 0C6.71571 0.000530145 0 6.5298 0 14.584C0 18.8008 1.0023 20.9882 4.23232 25.6972C6.49971 29.0026 12.3646 36.3645 13.9348 48H15.0001H16.0652C17.6355 36.3645 23.5004 29.0026 25.7678 25.6972C28.9978 20.9882 30 18.8008 30 14.584C30 6.5298 23.2844 0.000530145 15.0001 0Z"
        fill="#6433DF"
      />
      <circle
        cx="15"
        cy="15"
        r="6"
        fill={transparentCenter ? 'transparent' : 'white'}
        stroke="#32008C"
      />
      <path
        d="M15 0.5C23.0216 0.500513 29.5 6.8191 29.5 14.584C29.5 16.6463 29.2557 18.1821 28.6299 19.7725C27.998 21.3781 26.9685 23.0625 25.3555 25.4141C23.1272 28.6624 17.3078 35.978 15.6338 47.5H14.3662C12.6924 35.978 6.87276 28.6624 4.64453 25.4141C3.03155 23.0625 2.00202 21.3781 1.37012 19.7725C0.744285 18.1821 0.5 16.6463 0.5 14.584C0.500023 6.81913 6.97845 0.500566 15 0.5Z"
        stroke="#32008C"
      />
    </svg>
  );
}

// 경계 안/밖 안내 — 기존 toast를 대체. 스나이핑 중 상시 노출.
// 뷰포트가 좁아지면 문구가 줄바꿈되던 문제를 각 문구별 축약판으로 전환해 방지한다
// (긴 문구일수록 축약 전환 임계 뷰포트도 더 넓게 잡아야 함: inside=238px, outside=292px).
// 문구 선택은 CSS 미디어토글(hidden+min-[Npx]:inline)이 아니라 vw state로 직접 한다 —
// MF 크로스-리모트(shell+map) CSS가 각자 `.hidden{display:none}`을 정의해, 시트 삽입 순서가
// 다른 환경(카카오/구글 인앱 웹뷰 등)에서 shell의 `.hidden`이 demo2의 `@media …:inline` 토글을
// 덮어써 텍스트가 통째로 사라지는 문제가 있었다. 단일 텍스트 노드만 렌더하면 이 캐스케이드
// 순서와 무관하게 안전하다.
// hasPoint=false(스팟 없이 "어디서나" 진입)면 상품 경계 판정 자체가 없으므로 안내 문구가
// 갈린다 — restricted=true(북한 경계 안)면 차단 문구, 아니면 기존 point-less 안내 유지.
function SnipeStatusPill({
  inside,
  hasPoint,
  restricted,
  vw,
}: {
  inside: boolean | null;
  hasPoint: boolean;
  restricted: boolean;
  vw: number;
}) {
  const text = !hasPoint
    ? restricted
      ? '이 지역에서는 게시물을 등록할 수 없습니다.'
      : '원하는 위치를 지정해 주세요.'
    : inside
      ? vw >= 238
        ? '스팟 게시물 작성이 가능합니다.'
        : '게시물 작성 가능합니다.'
      : vw >= 292
        ? '스팟 경계 안에서 위치를 지정해 주세요.'
        : '경계 안에서 위치를 지정해주세요.';

  return (
    <div className="pointer-events-none flex w-full justify-center px-3 pt-3 mb-[28px]">
      <div
        className="pointer-events-auto flex max-w-[301px] items-center justify-center rounded-full px-6 py-4"
        style={{
          background: 'rgba(50, 0, 140, 0.85)',
          boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.04)',
        }}
      >
        <span className="catch-snipe-status-text whitespace-nowrap text-center text-white">
          {text}
        </span>
      </div>
    </div>
  );
}

export default function CatchSnipeOverlay() {
  const { nav, point } = useOceanSheetParams();
  const map = useMapStore((s) => s.map);
  const snipeInside = useMapStore((s) => s.snipeInside);
  const snipeSettling = useMapStore((s) => s.snipeSettling);
  const snipeRestricted = useMapStore((s) => s.snipeRestricted);
  const [, setSearchParams] = useSearchParams();

  const isActive = nav === 'catchSnipe';

  // 마운트 시점(=최초 렌더)에 이미 nav=catchSnipe가 URL에 박혀있으면 정상 플로우(버튼 클릭으로
  // 마운트 이후 세팅)가 아니라 URL 직접 접근/새로고침(또는 이전 세션에 남은 stale param)이다 —
  // 딱 1회만 플로우 param을 벗기고 진입 컨텍스트로 되돌린다(point 있으면 스팟 모달이,
  // 없으면 지도가 자연히 남는다).
  //
  // isDirectAccessBlocking은 state다(ref였을 때는 바운스가 끝난 뒤에도 값이 고정돼, 이후
  // 정상적으로 nav=catchSnipe가 다시 세팅돼도 오버레이가 영영 안 뜨는 회귀가 있었다).
  const initialNavRef = useRef(nav);
  const wasDirectAccess = initialNavRef.current === 'catchSnipe';
  const [isDirectAccessBlocking, setIsDirectAccessBlocking] =
    useState(wasDirectAccess);
  useEffect(() => {
    if (!wasDirectAccess) return;
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, { nav: null, creg: null, snipe: null }),
        ),
      { replace: true },
    );
    setIsDirectAccessBlocking(false);
    // 마운트 1회만 검사 — 정상 플로우 중 nav 변경엔 반응하지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 지도 컨테이너 중심의 뷰포트 좌표 — 스나이핑 핀을 map.getCenter() 지점 위에 정확히 올린다
  const [crossPos, setCrossPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  // 뷰포트 폭 — 안내 pill/확인버튼 문구를 CSS 미디어토글 대신 JS로 직접 선택하기 위함
  // (SnipeStatusPill 상단 주석 참고).
  const [vw, setVw] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 640,
  );
  useEffect(() => {
    if (!isActive || !map) return;
    const update = () => {
      const rect = map.getElement().getBoundingClientRect();
      setCrossPos({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      setVw(window.innerWidth);
    };
    update();
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      setCrossPos(null);
    };
  }, [isActive, map]);

  // isDirectAccessBlocking: 바운스 처리가 커밋되기 전(첫 렌더~effect 실행 사이) 오버레이가
  // 잠깐 비치는 것만 방지 — 바운스 완료 후에는 false로 풀려 이후 정상 진입을 막지 않는다.
  if (!isActive || isDirectAccessBlocking) return null;

  // 진입 morph 중에는 비활성(이동 중 좌표로 등록 방지).
  // point 있음(기존 플로우): null(판정 전/폴리곤 없음)은 허용, 명시적으로 경계 밖(false)일 때만 차단.
  // point 없음(어디서나 플로우): 상품 경계가 아니라 북한 경계 판정 — 안(restricted=true)이면 차단.
  const canConfirm =
    !snipeSettling && (point ? snipeInside !== false : !snipeRestricted);

  const handleConfirm = () => {
    if (!map || !canConfirm) return; // 비활성 상태에선 버튼 자체가 disabled라 클릭이 도달하지 않음
    const center = map.getCenter();
    // replace: 스나이핑 확인은 "게시물 등록" 플로우의 중간 기술 상태일 뿐이라 별도 히스토리
    // 항목으로 쌓지 않는다 — 폼 제출 후 완료 페이지에서 뒤로가기하면 스나이핑 모드를 거치지
    // 않고 곧장 스팟 모달로 돌아가야 한다.
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: null,
            snipe: `${center.y},${center.x}`,
            creg: 'form',
          }),
        ),
      { replace: true },
    );
  };

  const handleCancel = () => {
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: null,
          }),
        ),
      { replace: false },
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        pointerEvents: 'none',
        maxWidth: '1024px',
        margin: '0 auto',
      }}
    >
      {/* 스나이핑 핀 — 지도 컨테이너 중심(판정·등록 좌표와 동일 지점)에 고정.
          핀은 지도 마커 모양(teardrop)이라 최하단 중앙이 실제 좌표가 되도록
          translateY를 -100%로 앵커한다 (기존 크로스헤어의 -50%/-50% 중앙 앵커와 다름). */}
      {crossPos && (
        <div
          style={{
            position: 'fixed',
            left: crossPos.x,
            top: crossPos.y,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'none',
          }}
        >
          <SnipePin />
        </div>
      )}

      {/* 하단: 경계 안내 pill(상시 노출, 기존 toast 대체) + 취소/확인 버튼 바.
          래퍼 자체는 pointerEvents:none — pill 좌우 여백처럼 투명한 영역까지
          지도 드래그를 막지 않도록, 실제 클릭 가능한 요소(pill 박스·버튼바)에만
          개별로 pointer-events를 다시 켠다. */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <SnipeStatusPill
          inside={snipeInside}
          hasPoint={!!point}
          restricted={snipeRestricted}
          vw={vw}
        />

        <div
          className="pointer-events-auto"
          style={{
            width: '100%',
            background: '#fff',
            borderTop: '1px solid #E5E7EB',
            padding: '12px 16px 0',
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleCancel}
              style={{
                flex: 1,
                height: '48px',
                borderRadius: '4px',
                background: '#F3F3F3',
                color: '#363636',
                fontSize: '15px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
              }}
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              style={{
                flex: 1,
                height: '48px',
                borderRadius: '4px',
                background: canConfirm ? '#32008C' : '#C7CCD6',
                color: '#fff',
                fontSize: '15px',
                fontWeight: 600,
                border: 'none',
                cursor: canConfirm ? 'pointer' : 'default',
              }}
            >
              {/* wrapper padding 16px×2 + gap 8px 기준 역산: 버튼(flex:1) 폭이 177px
                  미만이 되는 지점은 뷰포트 394px 미만 — 그 아래에서 축약 문구로 전환.
                  CSS 미디어토글 대신 vw state로 직접 선택(SnipeStatusPill 상단 주석 참고) */}
              {vw >= 394 ? '이 위치로 게시물 등록하기' : '게시물 등록하기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
