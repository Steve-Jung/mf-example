import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Sheet } from 'react-modal-sheet';
import { APP_NAV_HEIGHT } from '../../AppNavigation';

// apps/demo1/src/components/mapSheet/SheetFragment.tsx에서 그대로 이식 — 상품상세
// 도메인 전용 시트 프리미티브라 지도 쪽 SheetFragment(apps/demo2)와는 별개로 유지한다.
// FRAME_MAX_WIDTH_PX: packages/ui/tailwind.config.js의 `max-w-frame-tablet` 토큰과 동일
// 값(1024) — 모달/딤을 프레임 폭에 가둘 때 쓴다. 값 드리프트를 피하려 리터럴을 여기
// 하나에만 둔다(apps/demo2·apps/demo1 각자 로컬 상수를 이미 이 값으로 갖고 있음).
const FRAME_MAX_WIDTH_PX = 1024;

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

/** 드래그 스냅 애니메이션 duration — tweenConfig.duration과 동기화, 소비처의 지연 반영에도 재사용. */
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
 * react-modal-sheet 라이브러리 기본 인디케이터(Sheet.DragIndicator)를 그대로 사용.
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
  const [layerEl, setLayerEl] = useState<HTMLDivElement | null>(null);
  const layerRef = useCallback((el: HTMLDivElement | null) => {
    if (el) setLayerEl(el);
  }, []);

  const [isAtTop, setIsAtTop] = useState(false);
  const atTopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 라이브러리 자체 onClose(백드롭 클릭)와 onSnap(0)(드래그-투-닫기)이 같은 닫힘 동작에
  // 중복으로 걸릴 수 있어 onClose 이중호출 가드.
  const isClosingRef = useRef(false);
  const guardedOnClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    sheetProps.onClose?.();
  }, [sheetProps]);

  useEffect(() => {
    if (coverNav === false) return;
    document.documentElement.style.setProperty('--header-safe-bg', '#ffffff');
  }, [coverNav]);

  useEffect(() => {
    return () => {
      if (coverNav !== false) {
        if (atTopTimer.current) clearTimeout(atTopTimer.current);
        document.documentElement.style.removeProperty('--header-safe-bg');
      }
    };
  }, [coverNav]);

  const enableMobileSnap = !!mobileSnap;
  const snapPoints: number[] = enableMobileSnap
    ? [0, -mobileSnapTopPx, 1]
    : [0, 1];
  const fullSnapIndex = snapPoints.length - 1;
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
      position: 'absolute' as const,
      ...sheetProps.style,
    },
    onClose: guardedOnClose,
    onSnap: (snapIndex: number) => {
      if (snapIndex === 0) {
        guardedOnClose();
      } else {
        isClosingRef.current = false;
      }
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
      ...(enableMobileSnap ? { maxHeight: SHEET_FULL_HEIGHT_CSS } : {}),
      ...containerProps?.style,
      ...(isAtTop ? { borderRadius: '0' } : {}),
    },
  };

  const mergedContentProps = {
    ...contentProps,
    style: {
      paddingBottom:
        coverNav !== false
          ? 'env(safe-area-inset-bottom)'
          : `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom))`,
      ...contentProps?.style,
    },
  };

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    document.addEventListener('wheel', handleWheel, { passive: false });
    return () => document.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <div ref={ref}>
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
            <Sheet.Content disableDrag {...mergedContentProps}>
              {children}
            </Sheet.Content>
          </Sheet.Container>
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
