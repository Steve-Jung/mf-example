'use client';
import { useRef } from 'react';
import { useNavigationType } from '@modern-js/runtime/router';
import { useSearchParams } from '@modern-js/runtime/router';
import { SlideOverModal } from '@mf-project/ui';
import { useDeferredActive } from '@mf-project/ui';
import { setStackParam } from '@mf-project/ui';
import { useCloseOverlay } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { useOverlayStackZIndex } from '@mf-project/ui';
import { useResetOnFreshEntry } from '@mf-project/ui';
import { useSlideOverController } from '@mf-project/ui';
import { OVERLAY_OPEN } from '@mf-project/ui';
import { POLICY_CATEGORY_STACK_KEY } from '@mf-project/ui';
import { POLICY_DOC_STACK_KEY } from '@mf-project/ui';
import { POLICY_STACK_KEY } from '@mf-project/ui';
import TermsPage from './mypage/terms/TermsPage';
import TermsHistoryPage from './mypage/terms/TermsHistoryPage';
import TermsDetailPage from './mypage/terms/TermsDetailPage';

// 하드 진입 폴백에서 위 레이어 키가 남으면 부모 없는 고아 레이어가 뜬다
const LIST_CLOSE_KEYS = [
  POLICY_STACK_KEY,
  POLICY_CATEGORY_STACK_KEY,
  POLICY_DOC_STACK_KEY,
];
const HISTORY_CLOSE_KEYS = [POLICY_CATEGORY_STACK_KEY, POLICY_DOC_STACK_KEY];
const DOC_CLOSE_KEYS = [POLICY_DOC_STACK_KEY];

/**
 * 약관을 어느 화면에서든 제자리에서 연다.
 * 경로 이동이 아니라 쿼리 스택이라 마이페이지·고객센터가 열린 채로 그 위에 얹힌다.
 * /policy/** 정식 경로는 크롤러·외부 링크용으로 그대로 남는다.
 */
export default function PolicyOverlayMount() {
  const [searchParams] = useSearchParams();

  const isListOpen = searchParams.get(POLICY_STACK_KEY) === OVERLAY_OPEN;
  const code = searchParams.get(POLICY_CATEGORY_STACK_KEY);
  const rawDoc = searchParams.get(POLICY_DOC_STACK_KEY);
  const docId = Number(rawDoc);

  const isHistoryOpen = isListOpen && !!code;
  const isDocOpen = isHistoryOpen && !!rawDoc && Number.isFinite(docId);

  return (
    <>
      <PolicyListLayer isOpen={isListOpen} searchParams={searchParams} />
      <PolicyHistoryLayer
        isOpen={isHistoryOpen}
        code={code}
        searchParams={searchParams}
      />
      <PolicyDocLayer
        isOpen={isDocOpen}
        code={code}
        policyId={isDocOpen ? docId : null}
        searchParams={searchParams}
      />
    </>
  );
}

function PolicyListLayer({
  isOpen,
  searchParams,
}: {
  isOpen: boolean;
  searchParams: URLSearchParams;
}) {
  const closeOverlay = useCloseOverlay(LIST_CLOSE_KEYS);
  const openOverlay = useOverlayNavigate();
  const zIndex = useOverlayStackZIndex('policy', isOpen, searchParams);
  const navigationType = useNavigationType();
  const resetKey = useResetOnFreshEntry(isOpen, navigationType);

  // 닫힐 때 통째로 언마운트되면 슬라이드아웃 애니메이션이 재생될 기회가 없다
  const everOpenedRef = useRef(false);
  if (isOpen) everOpenedRef.current = true;
  // 애니메이션이 끝난 뒤에는 놓아줘야 한다 — 오버레이는 document.body 포탈이라
  // 마운트를 유지하면 화면을 떠나도 시트 전체(노드·이미지)가 계속 남는다
  const keepMounted = useDeferredActive(isOpen);
  if (!keepMounted || !everOpenedRef.current) return null;

  return (
    <PolicyListSlideOver
      isOpen={isOpen}
      zIndex={zIndex}
      resetKey={resetKey}
      onClose={() => closeOverlay()}
      onOpenHistory={(code) =>
        openOverlay((prev) =>
          setStackParam(prev, POLICY_CATEGORY_STACK_KEY, code),
        )
      }
    />
  );
}

// 게이트를 통과한 뒤에만 훅이 존재해야 최초 마운트의 진입 애니메이션이 스킵되지 않는다
function PolicyListSlideOver({
  isOpen,
  zIndex,
  resetKey,
  onClose,
  onOpenHistory,
}: {
  isOpen: boolean;
  zIndex: number;
  resetKey: number;
  onClose: () => void;
  onOpenHistory: (code: string) => void;
}) {
  const { visible, closing, requestClose, handleTransitionEnd } =
    useSlideOverController(isOpen, onClose);

  return (
    <SlideOverModal
      visible={visible}
      interactive={!closing}
      onTransitionEnd={handleTransitionEnd}
      zIndex={zIndex}
    >
      <TermsPage
        onOpenHistory={onOpenHistory}
        onBack={requestClose}
        resetKey={resetKey}
      />
    </SlideOverModal>
  );
}

function PolicyHistoryLayer({
  isOpen,
  code,
  searchParams,
}: {
  isOpen: boolean;
  code: string | null;
  searchParams: URLSearchParams;
}) {
  const closeOverlay = useCloseOverlay(HISTORY_CLOSE_KEYS);
  const openOverlay = useOverlayNavigate();
  const zIndex = useOverlayStackZIndex('policyCategory', isOpen, searchParams);
  const navigationType = useNavigationType();
  const resetKey = useResetOnFreshEntry(isOpen, navigationType);

  // 슬라이드아웃 280ms 동안 쿼리가 이미 사라져 있어 마지막 값을 얼려둬야 한다
  const lastCodeRef = useRef<string | null>(null);
  if (isOpen && code) lastCodeRef.current = code;
  // 애니메이션이 끝난 뒤에는 놓아줘야 한다 — 오버레이는 document.body 포탈이라
  // 마운트를 유지하면 화면을 떠나도 시트 전체(노드·이미지)가 계속 남는다
  const keepMounted = useDeferredActive(isOpen);
  if (!keepMounted || lastCodeRef.current == null) return null;

  return (
    <PolicyHistorySlideOver
      code={lastCodeRef.current}
      isOpen={isOpen}
      zIndex={zIndex}
      resetKey={resetKey}
      onClose={() => closeOverlay()}
      onOpenDetail={(id) =>
        openOverlay((prev) =>
          setStackParam(prev, POLICY_DOC_STACK_KEY, String(id)),
        )
      }
    />
  );
}

function PolicyHistorySlideOver({
  code,
  isOpen,
  zIndex,
  resetKey,
  onClose,
  onOpenDetail,
}: {
  code: string;
  isOpen: boolean;
  zIndex: number;
  resetKey: number;
  onClose: () => void;
  onOpenDetail: (policyId: number) => void;
}) {
  const { visible, closing, requestClose, handleTransitionEnd } =
    useSlideOverController(isOpen, onClose);

  return (
    <SlideOverModal
      visible={visible}
      interactive={!closing}
      onTransitionEnd={handleTransitionEnd}
      zIndex={zIndex}
    >
      <TermsHistoryPage
        categoryCode={code}
        onOpenDetail={onOpenDetail}
        onBack={requestClose}
        resetKey={resetKey}
      />
    </SlideOverModal>
  );
}

function PolicyDocLayer({
  isOpen,
  code,
  policyId,
  searchParams,
}: {
  isOpen: boolean;
  code: string | null;
  policyId: number | null;
  searchParams: URLSearchParams;
}) {
  const closeOverlay = useCloseOverlay(DOC_CLOSE_KEYS);
  const zIndex = useOverlayStackZIndex('policyDoc', isOpen, searchParams);
  const navigationType = useNavigationType();
  const resetKey = useResetOnFreshEntry(isOpen, navigationType);

  const lastRef = useRef<{ code: string; policyId: number } | null>(null);
  if (isOpen && code && policyId != null) {
    lastRef.current = { code, policyId };
  }
  if (lastRef.current == null) return null;

  return (
    <PolicyDocSlideOver
      code={lastRef.current.code}
      policyId={lastRef.current.policyId}
      isOpen={isOpen}
      zIndex={zIndex}
      resetKey={resetKey}
      onClose={() => closeOverlay()}
    />
  );
}

function PolicyDocSlideOver({
  code,
  policyId,
  isOpen,
  zIndex,
  resetKey,
  onClose,
}: {
  code: string;
  policyId: number;
  isOpen: boolean;
  zIndex: number;
  resetKey: number;
  onClose: () => void;
}) {
  const { visible, closing, requestClose, handleTransitionEnd } =
    useSlideOverController(isOpen, onClose);

  return (
    <SlideOverModal
      visible={visible}
      interactive={!closing}
      onTransitionEnd={handleTransitionEnd}
      zIndex={zIndex}
    >
      <TermsDetailPage
        categoryCode={code}
        policyId={policyId}
        onBack={requestClose}
        resetKey={resetKey}
      />
    </SlideOverModal>
  );
}
