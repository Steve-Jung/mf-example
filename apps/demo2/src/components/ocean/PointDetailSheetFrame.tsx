import SheetFragment, {
  MOBILE_SNAP_TOP_PX,
  SNAP_ANIM_MS,
} from '@/components/common/SheetFragment';
import { SheetDragGuard } from '@/components/common/SheetFragment';
import SheetTitleBar from '@/components/common/SheetTitleBar';
import type { SheetTitleBarAction } from '@/components/common/SheetTitleBar';
import { useSheetScrollRestoration } from '@mf-project/ui';
import {
  type ReactNode,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import IcPen from '@/components/icon/IcPen';
import { IcClose } from '@mf-project/ui';
import { IcFavorite } from '@mf-project/ui';
import { IcShare } from '@mf-project/ui';

export interface PointModalHeaderProps {
  /** 모달 타이틀 바에 표시되는 고정 타이틀 (예: '스팟 정보') */
  title: string;
  /** 컨텐츠 헤더의 아이콘 박스 */
  icon?: ReactNode;
  /** 컨텐츠 헤더의 스팟 이름 */
  name?: string;
  /** 컨텐츠 헤더의 카테고리 라벨 (예: '바다스팟') */
  category?: string | null;
  /** 컨텐츠 헤더의 주소 */
  address?: string | null;
  /** 아이콘 박스 배경색 (기본 #F3F6FB) */
  iconBg?: string;
  showFavorite?: boolean;
  /** 즐겨찾기 활성 상태 (true = 노란 별) */
  isFavoriteActive?: boolean;
  onFavorite?: () => void;
  showClose?: boolean;
  onClose?: () => void;
  /** 공유 버튼 표시 여부 */
  showShare?: boolean;
  onShare?: () => void;
  /** 게시물정보 등록 버튼 표시 여부 */
  showRecord?: boolean;
  /** 게시물정보 등록 버튼 클릭 핸들러 */
  onRecord?: () => void;
  /** 게시물정보 등록 버튼 비활성 표시 — 클릭은 유지되며 안내 토스트는 onRecord에서 처리 */
  recordDisabled?: boolean;
  /** 컨텐츠 헤더 우측 슬롯 (예: 컴팩트 길안내 버튼) */
  headerAction?: ReactNode;
}

export interface PointModalFooterAction {
  key: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

interface PointDetailSheetFrameProps {
  isOpen: boolean;
  onClose: () => void;
  header: PointModalHeaderProps;
  tabs?: ReactNode;
  children: ReactNode;
  footerActions?: PointModalFooterAction[];
  fixedFooter?: boolean;
}

export default function PointDetailSheetFrame({
  isOpen,
  onClose,
  header,
  tabs,
  children,
  footerActions = [],
  fixedFooter = true,
}: PointDetailSheetFrameProps) {
  const hasFooter = footerActions.length > 0 && fixedFooter;

  // mobileSnap snapPoints = [0, -MOBILE_SNAP_TOP_PX, 1] → full = snapIndex 2.
  // isFull: 시트가 full 스냅에 도달했는지 추적 → 컨텐츠 높이 동적 계산에 사용.
  const [isFull, setIsFull] = useState(false);

  // react-modal-sheet가 onSnap을 애니메이션 시작 "전"에 동기 호출해, isFull(레이아웃
  // 트리거) 즉시 반영 시 relayout이 스냅 트랜지션과 겹쳐 끊겨 보인다 — 트랜지션 시간만큼 지연.
  const isFullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSnap = useCallback((snapIndex: number) => {
    if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    isFullTimerRef.current = setTimeout(() => {
      setIsFull(snapIndex === 2);
    }, SNAP_ANIM_MS);
  }, []);
  useEffect(() => {
    return () => {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    };
  }, []);

  // 모달이 닫힐 때(isOpen=false) isFull 리셋 → 다시 열리면 반오픈 초기 상태.
  useEffect(() => {
    if (!isOpen) {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
      setIsFull(false);
    }
  }, [isOpen]);

  // 스크롤 저장/복원 — 이 프레임은 콘텐츠 식별자 prop이 없어 열림 전이를 등장 판별로 쓴다.
  const scrollRef = useRef<HTMLDivElement>(null);
  const { handleScroll } = useSheetScrollRestoration(scrollRef, {
    storagePrefix: 'modal-scroll',
    isOpen,
  });

  // Sheet.Container는 항상 레이어 전체 높이(100%)로 고정되고 snap은 translateY만 바꿈.
  // 반오픈 시 컨테이너가 translateY(MOBILE_SNAP_TOP_PX)px 아래로 밀려
  // 컨텐츠 하단 MOBILE_SNAP_TOP_PX px가 viewport 밖으로 빠진 상태.
  // 컨텐츠 wrapper 높이를 현재 보이는 시트 영역에 맞춰 동적 조절해
  // 내부 스크롤 범위가 실제 가시 영역과 일치하도록 함.
  // 레이어 height = 100% = (100dvh - env(safe-area-inset-top))
  // · full: 100% → 전체 레이어를 꽉 채움
  // · 반오픈: calc(100% - MOBILE_SNAP_TOP_PX px) → 보이는 영역만큼만
  const contentHeight = isFull
    ? '100%'
    : `calc(100% - ${MOBILE_SNAP_TOP_PX}px)`;

  const titleActions: SheetTitleBarAction[] = [];
  if (header.showRecord) {
    titleActions.push({
      key: 'record',
      label: '게시물정보 등록',
      icon: (
        <IcPen
          fill={header.recordDisabled ? '#C7CCD6' : '#1A1A1A'}
          width={22}
          height={22}
        />
      ),
      onClick: header.onRecord,
      disabled: header.recordDisabled,
    });
  }
  if (header.showShare) {
    titleActions.push({
      key: 'share',
      label: '공유',
      icon: <IcShare width={22} height={22} />,
      onClick: header.onShare,
    });
  }
  if (header.showFavorite) {
    titleActions.push({
      key: 'favorite',
      label: '즐겨찾기',
      icon: (
        <IcFavorite isActive={header.isFavoriteActive} width={22} height={22} />
      ),
      onClick: header.onFavorite,
    });
  }
  if (header.showClose) {
    titleActions.push({
      key: 'close',
      label: '닫기',
      icon: <IcClose />,
      onClick: header.onClose,
    });
  }

  const headerSlot = (
    <div className="bg-white">
      <SheetTitleBar title={header.title} actions={titleActions} />
      {/* 2단: 컨텐츠 헤더 — onClick 없음, 가드 없이 드래그 영역 */}
      {(header.icon || header.name) && (
        <div className="flex items-start gap-3 px-6 py-3">
          {header.icon && (
            <div
              className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-[4px]"
              style={{ background: header.iconBg ?? '#F3F6FB' }}
            >
              <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full">
                {header.icon}
              </div>
            </div>
          )}
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-baseline gap-1.5">
              {header.name && (
                <span className="truncate text-[16px] font-semibold leading-[1.3] text-[#1A1A1A]">
                  {header.name}
                </span>
              )}
              {header.category && (
                <span className="shrink-0 text-[13px] font-normal leading-[1.3] text-[#767676]">
                  {header.category}
                </span>
              )}
            </div>
            {header.address && (
              <p className="mt-1 truncate text-[13px] leading-[1.4] text-[#767676]">
                {header.address}
              </p>
            )}
          </div>
          {/* 우측 액션 슬롯 (예: 컴팩트 길안내 버튼) */}
          {header.headerAction && (
            <div className="shrink-0 self-center">
              <SheetDragGuard>{header.headerAction}</SheetDragGuard>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <SheetFragment
        mobileSnap
        headerSlot={headerSlot}
        sheetProps={{
          isOpen,
          onClose,
          // full = snapIndex 2 (mobileSnap: [0, -335, 1])
          onSnap: handleSnap,
          style: { pointerEvents: 'none', maxWidth: '100%', margin: '0' },
        }}
        // Sheet 내장 scroller는 잠그고 내부 flex-1 div만 스크롤.
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
        backdropProps={{ style: { pointerEvents: 'none' } }}
      >
        {/*
         * flex column = 헤더(고정) / 본문(이 영역만 스크롤).
         * 높이를 snap 상태에 따라 동적으로 설정해 스크롤 범위가 실제 가시 영역과 일치.
         */}
        <div
          style={{
            height: contentHeight,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {tabs != null && <div className="flex-none bg-white">{tabs}</div>}

          {/* 본문 스크롤 영역 — fixed 버튼 높이(72px)만큼만 비운다.
           * safe-area 여백은 SheetFragment 컨테이너가 이미 갖고 있다. */}
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
            style={hasFooter ? { paddingBottom: '72px' } : undefined}
          >
            {children}
          </div>
        </div>
      </SheetFragment>

      {/*
       * 길안내 버튼 — SheetFragment 외부에 fixed.
       * Sheet.Container는 transform:translateY로 드래그되므로 내부에 두면 같이 움직임.
       * SheetFragment 레이어와 동일하게 maxWidth:1024px + margin:auto로
       * 데스크탑에서도 시트 너비 안에 정렬됨.
       */}
      {isOpen && hasFooter && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            maxWidth: '1024px',
            margin: '0 auto',
            zIndex: 100,
            paddingBottom: 'calc(12px + env(safe-area-inset-bottom))',
          }}
          className="border-t border-[#E5E7EB] bg-white px-4 pt-3"
        >
          <div
            className={`grid gap-3 ${footerActions.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}
          >
            {footerActions.map((action) => {
              const isPrimary = action.variant !== 'secondary';
              return (
                <button
                  key={action.key}
                  type="button"
                  onClick={action.onClick}
                  className={`flex h-12 items-center justify-center gap-2 rounded-[4px] text-[15px] font-semibold ${
                    isPrimary
                      ? 'bg-[#3B28CC] text-white'
                      : 'bg-[#EEF2F7] text-[#363636]'
                  }`}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
