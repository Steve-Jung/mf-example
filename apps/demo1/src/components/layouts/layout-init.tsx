'use client';
import { useEffect } from 'react';
import { useHeaderStore } from '@/store';
import { useLocation } from '@modern-js/runtime/router';

export default function LayoutInit() {
  const { pathname } = useLocation();
  const { initHeader } = useHeaderStore();

  useEffect(() => {
    initHeader();
  }, [initHeader, pathname]);

  // setCanGoBack 전송은 shell layout.tsx가 모든 라우트 변경에서 담당 (중복 전송 방지)

  return null;
}
