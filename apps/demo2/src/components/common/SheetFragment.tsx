import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Sheet } from 'react-modal-sheet';
import { APP_NAV_HEIGHT } from '@mf-project/ui';
import { FRAME_MAX_WIDTH_PX } from '@/constants/frame';

/** shell이 #app-frame 직속에 제공하는 오버레이 슬롯 — 씬 전환 GSAP 대상 밖 */
const OVERLAY_ROOT_ID = 'overlay-root-map';

/** 시트 콘텐츠 전체(full) 높이 = safe-area 아래 레이어 전체. svh: 브라우저 툴바 표시/숨김에 프레임이 재계산되지 않도록 최소 뷰포트에 고정 */
export const SHEET_FULL_HEIGHT_CSS = '100svh';

/** 지도 영역의 50% 높이. */
export const SHEET_HALF_HEIGHT_CSS = 'calc(100svh / 2)';

/**
 * mobileSnap 시트의 초기(반-열림) 스냅 위치 — 레이어 top(= safe-area-inset-top) 기준 px.
 * 레이어가 이미 safe-area 아래에서 시작하므로 이 값을 그대로 offset 으로 쓰면
 * 상태바 유무(브라우저/웹뷰)와 무관하게 콘텐츠 기준 동일한 위치에 열린다.
 * 값 산출: 공통헤더(45px) + 지도 컨트롤 오프셋(211px) + 버튼(40px) + 여백(23px) 등 ≈ 335px.
 */
export const MOBILE_SNAP_TOP_PX = 335;

type BaseSheetProps = Omit<ComponentProps<typeof Sheet>, 'children'>;
type SheetContainerProps = Omit<
  ComponentProps<typeof Sheet.Container>,
  'children'
>;
type SheetHeaderProps = Omit<ComponentProps<typeof Sheet.Header>, 'children'>;
type SheetContentProps = Omit<ComponentProps<typeof Sheet.Content>, 'children'>;
type SheetBackdropProps = Omit<
  ComponentProps<typeof Sheet.Backdrop>,
  'children'
>;

/** 드래그 스냅 애니메이션 duration — tweenConfig.duration 과 동기화. onSnap이 애니메이션
 *  시작 "전"에 동기 호출되므로, 레이아웃에 영향 주는 state는 이 값만큼 지연시켜 반영해야
 *  relayout이 스냅 트랜지션과 겹쳐 끊겨 보이지 않는다(호출부에서 재사용). */
export const SNAP_ANIM_MS = 200;

const DEFAULT_SHEET_PROPS = {
  initialSnap: 1,
  snapPoints: [0, 1],
  // 'content' 는 라이브러리 내부에서 maxHeight 를 강제 적용해 시트 상단이 잘림.
  // 'full' 은 maxHeight: "100%" (=layerEl 전체 높이) 를 적용해 레이어 top 까지 상승 가능.
  detent: 'full' as const,
  disableScrollLocking: true,
  style: { zIndex: 99 },
  // SNAP_ANIM_MS 와 결합 — 라이브러리 기본값 변경에 영향받지 않도록 명시.
  tweenConfig: { ease: 'easeOut' as const, duration: SNAP_ANIM_MS / 1000 },
  // 키보드 대응은 CommentInput 컴포저 전담 — rms 자체 회피는 --keyboard-inset-height 조작 +
  // https에서 virtualKeyboard.overlaysContent 전역 변경(vv 신호 오염)하므로 차단.
  avoidKeyboard: false,
};

const DEFAULT_CONTAINER_PROPS = {
  style: {
    boxShadow: 'none',
    borderRadius: '8px 8px 0 0',
    transition: 'border-radius 200ms ease-out',
    pointerEvents: 'auto' as const,
  },
};

interface SheetFragmentProps {
  ref?: Ref<HTMLDivElement>;
  sheetProps: BaseSheetProps;
  children: ReactNode;
  containerProps?: SheetContainerProps;
  /**
   * Sheet.Header(드래그 핸들) 내부에 렌더할 커스텀 헤더.
   * 미지정 시 라이브러리 기본 인디케이터(30px)를 그대로 렌더 → 다른 시트 무영향.
   */
  headerSlot?: ReactNode;
  headerProps?: SheetHeaderProps;
  contentProps?: SheetContentProps;
  backdropProps?: SheetBackdropProps;
  /** true면 모바일에서 mobileSnapTopPx 초기 스냅 + 스와이프 업 → full */
  mobileSnap?: boolean;
  /**
   * mobileSnap 초기 스냅 위치 — 레이어 top(safe-area-inset-top 아래) 기준 px.
   * 미지정 시 MOBILE_SNAP_TOP_PX(335)가 기본값으로 사용된다.
   * 시트별로 다른 위치가 필요할 때 이 prop으로 override.
   */
  mobileSnapTopPx?: number;
  /**
   * mobileSnap 활성 시 처음 열리는 스냅 위치.
   * 'partial'(기본, 기존 동작 유지) = mobileSnapTopPx 위치에서 시작, 위로 드래그하면 full.
   * 'full' = 열리자마자 full로 시작하되, 아래로 드래그하면 mobileSnapTopPx에 한 번 스냅된 뒤 완전히 닫힘.
   */
  mobileInitialSnap?: 'partial' | 'full';
  /**
   * false = 하단 네비 뒤에 뜸(z=9) + 콘텐츠 하단에 APP_NAV_HEIGHT 패딩 자동 추가.
   * 기본값(true) = 하단 네비·공통 헤더 포함 전체 화면 위(z=100). safe-area 아래부터 시작.
   */
  coverNav?: boolean;
  /**
   * 포털 레이어의 z-index. 미지정 시 기존대로 coverNav 기준(100/9)을 그대로 쓴다.
   * 같은 화면에 다른 SheetFragment나 document.body 포탈 오버레이(예: 플로팅 버튼)와
   * 경쟁할 때만 명시적으로 지정 — 기본 동작은 그대로 유지된다.
   */
  zIndex?: number;
}

/**
 * Sheet.Header 커스텀 children 최상단에 렌더하는 grab bar.
 * react-modal-sheet 라이브러리 기본 인디케이터(Sheet.DragIndicator)를 그대로 사용 — 바 2개가
 * 18px씩 2px 겹쳐서 합계 32px, 드래그 방향에 따라 서로 반대로 회전(위/아래 당길 때 휘어지고
 * 정지 시 rotate(0)으로 수평 정렬)한다. headerSlot을 커스텀 children으로 넘기면 라이브러리가
 * 이 기본 인디케이터를 자동 렌더하지 않으므로 여기서 명시적으로 재사용해 모든 시트(공통 모달·
 * 댓글 모달)가 동일한 인디케이터를 쓰도록 통일한다.
 */
export function SheetGrabBar() {
  return (
    <div className="flex h-[30px] items-center justify-center">
      <Sheet.DragIndicator />
    </div>
  );
}

/**
 * 자식의 네이티브 pointerdown 전파를 막아 Sheet.Header 드래그 핸들의
 * framer-motion 네이티브 리스너가 드래그를 시작하지 못하게 한다.
 * (React onPointerDown/Capture + stopPropagation은 네이티브 리스너를 막지 못하므로
 *  ref + 네이티브 addEventListener 로 처리)
 */
export function SheetDragGuard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stop = (e: PointerEvent) => e.stopPropagation();
    el.addEventListener('pointerdown', stop);
    return () => el.removeEventListener('pointerdown', stop);
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

function SheetFragment({
  ref,
  sheetProps,
  children,
  containerProps,
  headerSlot,
  headerProps,
  contentProps,
  backdropProps,
  mobileSnap,
  mobileSnapTopPx = MOBILE_SNAP_TOP_PX,
  mobileInitialSnap = 'partial',
  coverNav = true,
  zIndex,
}: SheetFragmentProps) {
  // fixed 포털 레이어 — 레이어가 top: env(safe-area-inset-top) 으로 시작하므로 시트 위치는
  // 레이어 기준 상대값만으로 결정되어 별도 safe-area 측정/보정이 필요 없다(플랫폼 간 자동 일관).
  const [layerEl, setLayerEl] = useState<HTMLDivElement | null>(null);
  const layerRef = useCallback((el: HTMLDivElement | null) => {
    if (el) setLayerEl(el);
  }, []);

  // 슬롯은 첫 렌더에 확정해야 한다 — 나중에 옮기면 레이어 DOM이 교체되며 Sheet가 재마운트된다.
  // 슬롯이 없는 standalone 하드진입에서는 제자리에 렌더한다(shell 밖이라 씬 전환도 없다).
  const [overlayRoot] = useState<HTMLElement | null>(() =>
    typeof document === 'undefined'
      ? null
      : document.getElementById(OVERLAY_ROOT_ID),
  );

  // 드래그-투-닫기는 라이브러리 onClose와 onSnap(0)이 같은 닫힘에 중복으로 걸린다 —
  // 닫기가 navigate(-1)이라 두 번 실행되면 히스토리를 두 칸 되감아 뒤 화면까지 닫힌다.
  const isClosingRef = useRef(false);
  // full 스냅 도달 여부 — onSnap 이벤트로 감지(SheetTopWatcher 높이 계산보다 신뢰도 높음).
  const [isAtTop, setIsAtTop] = useState(false);
  // 시트 스냅 애니메이션이 끝난 뒤 isAtTop 을 켜기 위한 지연 타이머.
  const atTopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 다시 열릴 때 가드를 풀어야 두 번째 닫기가 막히지 않는다
  useEffect(() => {
    if (sheetProps.isOpen) isClosingRef.current = false;
  }, [sheetProps.isOpen]);

  // 헤더 위까지 올라오는 coverNav 모달은 safe-area 배경을 시트 색으로 덮어야 한다
  useEffect(() => {
    if (coverNav === false) return;
    document.documentElement.style.setProperty('--header-safe-bg', '#ffffff');
  }, [coverNav]);

  // 언마운트 시 CSS 변수 초기화 + 대기 중인 타이머 취소.
  useEffect(() => {
    return () => {
      if (coverNav !== false) {
        if (atTopTimer.current) clearTimeout(atTopTimer.current);
        document.documentElement.style.removeProperty('--header-safe-bg');
      }
    };
  }, [coverNav]);

  const enableMobileSnap = !!mobileSnap;
  // 레이어가 이미 top: env(safe-area-inset-top) 아래에서 시작하므로, 레이어 top 기준 고정 offset(음수 px)만 준다.
  // → safeAreaTop 을 빼서 뷰포트 절대 위치로 고정하지 않으므로, 상태바 유무(브라우저/웹뷰)와 무관하게
  //   콘텐츠 기준 동일한 위치에 열린다.
  // mobileSnap: [0, -offset, 1] → 3개, full = index 2 / default: [0, 1] → 2개, full = index 1
  const snapPoints: number[] = enableMobileSnap
    ? [0, -mobileSnapTopPx, 1]
    : [0, 1];
  const fullSnapIndex = snapPoints.length - 1;
  // mobileInitialSnap='full' → 열리자마자 full(마지막 인덱스)에서 시작, 아래로 드래그하면
  // 그 사이 partial(index 1)에 한 번 스냅된 뒤 완전히 닫힌다. 'partial'(기본)은 기존 동작 그대로.
  const mobileInitialSnapIndex =
    mobileInitialSnap === 'full' ? fullSnapIndex : 1;

  const mergedSheetProps = {
    ...DEFAULT_SHEET_PROPS,
    ...sheetProps,
    ...(enableMobileSnap
      ? { snapPoints, initialSnap: mobileInitialSnapIndex }
      : {}),
    style: {
      ...DEFAULT_SHEET_PROPS.style,
      // fixed 레이어가 포함 블록 — 항상 absolute 로 레이어를 꽉 채움.
      position: 'absolute' as const,
      ...sheetProps.style,
    },
    onClose: () => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;
      sheetProps.onClose?.();
    },
    onSnap: (snapIndex: number) => {
      if (snapIndex === 0) {
        if (!isClosingRef.current) {
          isClosingRef.current = true;
          sheetProps.onClose?.();
        }
      } else {
        isClosingRef.current = false;
      }
      // full 스냅 도달 여부 업데이트 — border-radius 직각 전환 + 헤더 색 전환에 사용.
      // full 스냅: 시트 상승 애니메이션(SNAP_ANIM_MS)이 끝난 뒤 전환 시작.
      // 그 외(내려감/닫힘): 즉시 복귀하고 대기 중인 타이머는 취소.
      if (coverNav !== false) {
        if (atTopTimer.current) clearTimeout(atTopTimer.current);
        if (snapIndex === fullSnapIndex) {
          atTopTimer.current = setTimeout(() => setIsAtTop(true), SNAP_ANIM_MS);
        } else {
          setIsAtTop(false);
        }
      }
      sheetProps.onSnap?.(snapIndex);
    },
  };

  const mergedContainerProps = {
    ...DEFAULT_CONTAINER_PROPS,
    ...containerProps,
    style: {
      ...DEFAULT_CONTAINER_PROPS.style,
      // 컨테이너(콘텐츠 아님)가 safe-area 여백을 소유해야 소비처가 contentProps로
      // padding을 덮어써도 보정이 남고, 자식의 height:100%·calc(100% - snap) 계산에도
      // 자동 반영된다. coverNav=false 일 때는 하단 네비 높이도 함께 비운다.
      paddingBottom:
        coverNav !== false
          ? 'env(safe-area-inset-bottom)'
          : `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom))`,
      // mobileSnap 시 시트 최대 높이를 full(=레이어 전체)로 제한.
      ...(enableMobileSnap ? { maxHeight: SHEET_FULL_HEIGHT_CSS } : {}),
      ...containerProps?.style,
      // full 스냅 도달 시 직각 모서리 — 항상 마지막에 적용.
      ...(isAtTop ? { borderRadius: '0' } : {}),
    },
  };

  // 하단 여백은 컨테이너가 소유한다 — 여기서 또 주면 safe-area가 이중으로 쌓인다.
  const mergedContentProps = { ...contentProps };

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    document.addEventListener('wheel', handleWheel, { passive: false });
    return () => document.removeEventListener('wheel', handleWheel);
  }, []);

  /* fixed 포털 레이어.
     - 씬 전환 GSAP(transform·filter)이 걸린 조상 밖에 있어야 containing block이 뷰포트로 유지된다.
       조상 안에 있으면 전환 중 시트가 함께 흔들리고, 전환이 끝나 transform이 제거되는 순간
       레이어 크기가 급변해 react-modal-sheet가 snap을 다시 계산한다.
     - 씬별 숨김은 슬롯(#overlay-root-map)의 visibility를 shell이 제어한다.
     - position:fixed 라 main 의 overflow:hidden 클리핑을 벗어남.
     - coverNav(기본값): top = env(safe-area-inset-top) → 모달이 safe-area 영역에 진입하지 않음.
     - pointerEvents:none 으로 시트 콘텐츠/backdrop 외 영역은 클릭 통과. */
  const layer = (
    <div
      ref={layerRef}
      style={{
        position: 'fixed',
        top: coverNav !== false ? 'env(safe-area-inset-top)' : 0,
        bottom: 0,
        left: 0,
        right: 0,
        maxWidth: FRAME_MAX_WIDTH_PX,
        margin: '0 auto',
        zIndex: zIndex ?? (coverNav !== false ? 100 : 9),
        pointerEvents: 'none',
      }}
    />
  );

  return (
    <div ref={ref}>
      {overlayRoot ? createPortal(layer, overlayRoot) : layer}
      {layerEl && (
        <Sheet {...mergedSheetProps} mountPoint={layerEl}>
          <Sheet.Container {...mergedContainerProps}>
            <Sheet.Header {...(headerProps || {})}>
              {headerSlot != null ? (
                <>
                  <SheetGrabBar />
                  {headerSlot}
                </>
              ) : undefined}
            </Sheet.Header>
            {/* 내장 scroller가 콘텐츠를 스크롤. 헤더 고정은 각 시트가 sticky로 처리.
                disableDrag: 콘텐츠 영역 드래그로 시트가 닫히지 않게(스냅은 핸들 영역에서). */}
            <Sheet.Content disableDrag {...mergedContentProps}>
              {children}
            </Sheet.Content>
          </Sheet.Container>
          {/* 라이브러리 base 스타일이 unstyled여도 position:fixed를 남겨(styles.backdrop.base)
              딤이 mountPoint 레이어(위 1024px 컬럼)를 벗어나 뷰포트 전체를 덮는다.
              position:absolute로 덮어써 레이어(=포함 블록) 기준으로 가둔다. */}
          <Sheet.Backdrop
            unstyled
            {...(backdropProps || {})}
            style={{ position: 'absolute', ...backdropProps?.style }}
          />
        </Sheet>
      )}
    </div>
  );
}

export default SheetFragment;
