import { SheetFragment } from '@mf-project/ui';
import { SheetDragGuard } from '@mf-project/ui';
import { SNAP_ANIM_MS } from '@mf-project/ui';
import { IcFavorite } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import SheetTitleBar from '@/components/common/SheetTitleBar';
import type { SheetTitleBarAction } from '@/components/common/SheetTitleBar';
import {
  type ReactNode,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';

// 장소 시트는 게시물정보 등록 버튼(showRecord)을 쓰지 않는다(demo2의 다른 스팟 시트인
// PostSheet 전용 기능) — 그 분기를 이식하지 않아 IcPen 의존도 없다.
export interface PointModalHeaderProps {
  title: string;
  icon?: ReactNode;
  name?: string;
  category?: string | null;
  address?: string | null;
  iconBg?: string;
  showFavorite?: boolean;
  isFavoriteActive?: boolean;
  onFavorite?: () => void;
  showClose?: boolean;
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
  /** 닫힘 애니메이션이 완전히 끝난 뒤 호출된다(즉시 호출 아님) — 호스트는 여기서 실제
   *  언마운트/URL 정리를 수행하면 된다. 드래그·X버튼 등 닫기 트리거 자체는 이 컴포넌트가
   *  내부에서 처리하고 라이브러리의 닫힘 애니메이션을 끝까지 재생시킨다. */
  onClose: () => void;
  header: PointModalHeaderProps;
  tabs?: ReactNode;
  /** 값이 바뀌면 본문 스크롤을 상단으로 되돌린다(탭 전환 등). */
  scrollResetKey?: string | number;
  children: ReactNode;
  footerActions?: PointModalFooterAction[];
  fixedFooter?: boolean;
}

export default function PointDetailSheetFrame({
  isOpen,
  onClose,
  header,
  tabs,
  scrollResetKey,
  children,
  footerActions = [],
  fixedFooter = true,
}: PointDetailSheetFrameProps) {
  const hasFooter = footerActions.length > 0 && fixedFooter;

  const [isFull, setIsFull] = useState(false);

  useEffect(() => {
    if (!isOpen) setIsFull(false);
  }, [isOpen]);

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

  // 닫힘 애니메이션을 끝까지 재생하려면 즉시 언마운트하지 말고 localOpen만 내려야 한다.
  // 뒤로가기로 port= 쿼리가 사라져도 닫히려면 isOpen 변화를 그대로 미러링해야 한다.
  const [localOpen, setLocalOpen] = useState(isOpen);
  useEffect(() => {
    setLocalOpen(isOpen);
  }, [isOpen]);
  const requestClose = useCallback(() => setLocalOpen(false), []);

  // 스크롤 복원(location.key 기반)은 apps/demo2 원본에서 demo2 자신의 라우터 훅에 의존했다.
  // place-detail 패키지는 라우터를 모르므로(공통 헤더/네비와 동일 철학) 이 부분은
  // 소비 앱이 필요하면 별도로 다루게 하고, 여기서는 매번 열릴 때 상단으로 리셋한다.
  const scrollRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    // 열리는 순간에만 리셋해야 이미 열린 채로 위에 다른 오버레이가 쌓일 때 스크롤이 안 튄다
    if (justOpened && scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [isOpen]);

  // 탭을 바꾸면 이전 탭에서 내려둔 스크롤 위치가 남아 있으면 안 된다
  const prevScrollResetKeyRef = useRef(scrollResetKey);
  useEffect(() => {
    if (prevScrollResetKeyRef.current === scrollResetKey) return;
    prevScrollResetKeyRef.current = scrollResetKey;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [scrollResetKey]);

  const contentHeight = isFull ? '100%' : 'calc(100% - 335px)';

  const titleActions: SheetTitleBarAction[] = [];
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
      onClick: requestClose,
    });
  }

  const headerSlot = (
    <div className="bg-white">
      <SheetTitleBar title={header.title} actions={titleActions} />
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
          isOpen: localOpen,
          onClose: requestClose,
          onCloseEnd: onClose,
          onSnap: handleSnap,
          style: { pointerEvents: 'none', maxWidth: '100%', margin: '0' },
        }}
        // Sheet 내장 scroller는 잠그고 내부 flex-1 div만 스크롤.
        // paddingBottom은 덮지 않는다 — SheetFragment가 여기에 safe-area 여백을 얹는다.
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
        backdropProps={{ style: { pointerEvents: 'none' } }}
      >
        <div
          style={{
            height: contentHeight,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {tabs != null && <div className="flex-none bg-white">{tabs}</div>}

          {/* 본문 스크롤 영역 — fixed 버튼 높이(72px)만큼만 비운다.
           * safe-area 여백은 SheetFragment가 이미 갖고 있다. */}
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
            style={hasFooter ? { paddingBottom: '72px' } : undefined}
          >
            {children}
          </div>
        </div>
      </SheetFragment>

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
