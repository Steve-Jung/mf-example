'use client';
import { setStackParam } from './overlayStack';
import { useOverlayNavigate } from './overlayStack';
import { OVERLAY_OPEN } from './overlayStack';

/** 약관 오버레이 — 목록/이력/본문 3단이 각자 자기 키로 스택에 오른다 */
export const POLICY_STACK_KEY = 'policy';
export const POLICY_CATEGORY_STACK_KEY = 'policyCategory';
export const POLICY_DOC_STACK_KEY = 'policyDoc';

/**
 * 약관을 여는 유일한 경로. 경로 이동이 아니라 쿼리 스택이라 마이페이지·고객센터가 열린 채로
 * 그 위에 얹힌다. 카테고리를 주면 목록을 깔고 이력까지 한 번에 연다.
 */
export function useOpenPolicyOverlay() {
  const openOverlay = useOverlayNavigate();

  return (categoryCode?: string) => {
    openOverlay((prev) => {
      const opened = setStackParam(prev, POLICY_STACK_KEY, OVERLAY_OPEN);
      if (!categoryCode) return opened;
      return setStackParam(opened, POLICY_CATEGORY_STACK_KEY, categoryCode);
    });
  };
}
