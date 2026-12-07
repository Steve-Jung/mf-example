'use client';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { SlideOverModal } from '../common/SlideOverModal';
import { useSlideOverController } from '../common/useSlideOverController';
import { DetailSheetHeader } from '../common/DetailSheetHeader';
import { useDeferredActive } from '../common/useDeferredActive';
import { useOverlayStackZIndex } from '../common/overlayStack';
import { useOverlayNavigate } from '../common/overlayStack';
import { useCloseOverlay } from '../common/overlayStack';
import { setStackParam } from '../common/overlayStack';
import { StackDemoPanel } from './StackDemoPanel';

interface DemoLayerProps {
  enabled: boolean;
  /** URL 키 — 여러 개면 같은 슬롯을 나눠 쓰는 배타 키(type1/type2) */
  paramKeys: readonly string[];
  /** URL 키별 overlayStack STACK_KEY_CANONICAL 값 — z 계산 기준 */
  canonicalOf: Record<string, string>;
  title: string;
  children: (key: string, value: string) => ReactNode;
}

// 같은 셸로 여러 레이어를 띄워야 스택 동작(z·슬라이드·닫기)이 레이어 종류와 무관함을 보여 줄 수 있다
function DemoLayer({
  enabled,
  paramKeys,
  canonicalOf,
  title,
  children,
}: DemoLayerProps) {
  const [searchParams] = useSearchParams();
  const key = paramKeys.find((k) => searchParams.get(k));
  const value = key ? searchParams.get(key) : null;
  const isOpen = enabled && !!key && !!value;
  const zIndex = useOverlayStackZIndex(
    canonicalOf[key ?? paramKeys[0]],
    isOpen,
    searchParams,
  );
  const closeOverlay = useCloseOverlay(paramKeys);

  // 닫히는 동안에도 마지막 내용을 그려야 슬라이드아웃이 빈 화면으로 나가지 않는다
  const lastRef = useRef<{ key: string; value: string } | null>(null);
  if (isOpen && key && value) lastRef.current = { key, value };
  const keepMounted = useDeferredActive(isOpen);

  if (!keepMounted || !lastRef.current) return null;

  return (
    <DemoSheet
      isOpen={isOpen}
      zIndex={zIndex}
      title={title}
      onClose={() => closeOverlay()}
    >
      {children(lastRef.current.key, lastRef.current.value)}
    </DemoSheet>
  );
}

interface DemoSheetProps {
  isOpen: boolean;
  zIndex: number;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

// 컨트롤러는 게이트 안쪽에서 마운트돼야 첫 열림에 진입 슬라이드가 재생된다
function DemoSheet({
  isOpen,
  zIndex,
  title,
  onClose,
  children,
}: DemoSheetProps) {
  const controller = useSlideOverController(isOpen, onClose);

  return (
    <SlideOverModal
      visible={controller.visible}
      interactive={!controller.closing}
      onTransitionEnd={controller.handleTransitionEnd}
      transition={controller.transitionEnabled}
      zIndex={zIndex}
    >
      <DetailSheetHeader title={title} onBack={controller.requestClose} />
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </SlideOverModal>
  );
}

const DEMO_COUNT = 3;
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

export interface StackDemoOverlaysProps {
  /** 이 앱이 지금 오버레이 호스트인지 — 같은 URL 을 여러 앱이 동시에 그리지 않게 한다 */
  enabled: boolean;
}

/**
 * 데모 스택. 각 레이어는 URL 키 하나로 열리고, 쌓인 순서가 곧 z 순서다.
 * 이미 아래에 열린 레이어로 가는 버튼은 두지 않는다 — 진입 경로마다 키를 나눠 막는다.
 */
export function StackDemoOverlays({ enabled }: StackDemoOverlaysProps) {
  const openOverlay = useOverlayNavigate();
  const open = (key: string, value: string) =>
    openOverlay((prev) => setStackParam(prev, key, value));
  const openItem = (idx: string) =>
    openOverlay((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('type2');
      return setStackParam(next, 'type1', idx);
    });

  return (
    <>
      <DemoLayer
        enabled={enabled}
        paramKeys={['eventList']}
        canonicalOf={{ eventList: 'eventList' }}
        title="이벤트"
      >
        {(key) => (
          <StackDemoPanel
            paramKey={key}
            title="이벤트 목록"
            description="항목을 누르면 이벤트 상세가 위에 쌓입니다."
            items={range(DEMO_COUNT).map((n) => ({
              label: `이벤트 ${n}`,
              onClick: () => open('event', `event-${n}`),
            }))}
          />
        )}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['event']}
        canonicalOf={{ event: 'event' }}
        title="이벤트 상세"
      >
        {(key, value) => {
          const n = value.replace('event-', '');
          return (
            <StackDemoPanel
              paramKey={key}
              title={`이벤트 ${n}`}
              description="이벤트 대상 상품을 열면 상품 상세가 위에 쌓입니다."
              actions={[
                { label: '상품 상세 열기', onClick: () => openItem(`10${n}`) },
              ]}
            />
          );
        }}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['type1', 'type2']}
        canonicalOf={{ type1: 'itemDetail', type2: 'itemDetail' }}
        title="상품 상세"
      >
        {(key, value) => (
          <StackDemoPanel
            paramKey={key}
            title={`상품 ${value}`}
            description="이 상품의 소식 목록을 열면 위에 쌓입니다."
            actions={[
              {
                label: '소식 목록 열기',
                onClick: () => open('type1Reports', `${key}-${value}`),
              },
            ]}
          />
        )}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['type1Reports']}
        canonicalOf={{ type1Reports: 'type1Reports' }}
        title="상품 소식"
      >
        {(key, value) => (
          <StackDemoPanel
            paramKey={key}
            title="상품 소식 목록"
            description={`${value} 의 소식입니다. 항목을 누르면 소식 상세가 위에 쌓입니다.`}
            items={range(DEMO_COUNT).map((n) => ({
              label: `소식 ${n}`,
              onClick: () => open('ownerReport', String(n)),
            }))}
          />
        )}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['ownerReport']}
        canonicalOf={{ ownerReport: 'ownerReport' }}
        title="상품 소식 상세"
      >
        {(key, value) => (
          <StackDemoPanel
            paramKey={key}
            title={`상품 소식 ${value}`}
            description="이 상품은 이미 아래에 열려 있어 상품 상세로 가는 버튼을 두지 않습니다."
          />
        )}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['reports']}
        canonicalOf={{ reports: 'reports' }}
        title="전체 소식"
      >
        {(key) => (
          <StackDemoPanel
            paramKey={key}
            title="전체 소식 목록"
            description="항목을 누르면 소식 상세가 위에 쌓입니다."
            items={range(DEMO_COUNT).map((n) => ({
              label: `소식 ${n}`,
              onClick: () => open('report', String(n)),
            }))}
          />
        )}
      </DemoLayer>

      <DemoLayer
        enabled={enabled}
        paramKeys={['report']}
        canonicalOf={{ report: 'report' }}
        title="소식 상세"
      >
        {(key, value) => (
          <StackDemoPanel
            paramKey={key}
            title={`소식 ${value}`}
            description="전체 소식에서 열었기 때문에 아래에 상품 상세가 없어 상품으로 이동할 수 있습니다."
            actions={[
              {
                label: '상품 상세 열기',
                onClick: () => openItem(`30${value}`),
              },
            ]}
          />
        )}
      </DemoLayer>
    </>
  );
}
