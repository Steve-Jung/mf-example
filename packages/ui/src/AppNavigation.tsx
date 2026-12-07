'use client';

import React, { useEffect, useRef } from 'react';

export const APP_NAV_HEIGHT = 60;
export const APP_NAV_BORDER_RADIUS = 24;

import { Link } from 'react-router';
import { useAuthStore } from '@mf-project/global-state';
import { buildLoginHref, useCurrentPathForHref } from './utils/loginHref';
import { convertImageUrl } from './ItemDetail/utils';

interface AppNavigationProps {
  activeService?: 'demo2' | 'demo1' | null;
  pathname?: string;
  /**
   * 탭 이동 방식.
   * - 'spa'(기본값, 하위호환): react-router `Link`로 클라이언트 SPA 네비게이션. shell의 단일
   *   Router 컨텍스트(basename='') 안에서만 유효 — 기존 shell 호출부는 동작 무변경.
   * - 'reload': 일반 `<a href>`로 브라우저 풀 네비게이션. demo1/demo2가 LB로부터 하드 진입돼
   *   자기 파일라우트 트리(basename='/demo1'|'/demo2')에서 이 컴포넌트를 렌더할 때 필수 —
   *   `Link`를 쓰면 basename이 얹혀 예: demo1에서 '/demo2' 클릭 시 실제 이동이 '/demo1/map'이
   *   되어 자기 라우트에 없는 경로라 404가 난다(2026-07-06 확인). 절대경로 `<a>`는 basename을
   *   타지 않고 브라우저가 그대로 이동해 LB가 올바른 서비스로 라우팅한다.
   */
  navMode?: 'spa' | 'reload';
}

export function AppNavigation({
  activeService,
  pathname = '',
  navMode = 'spa',
}: AppNavigationProps) {
  const { isLogin, user } = useAuthStore();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // 일부 안드로이드 웹뷰는 JS의 강제 레이아웃 read 없이는 env(safe-area-inset-bottom) 반영분을
    // 페인트에 실어보내지 않는다.
    navRef.current?.getBoundingClientRect();
  }, []);
  const currentPath = useCurrentPathForHref();

  const isHome = activeService == null;
  const isMap = activeService === 'demo2';
  const isDemo1 = activeService === 'demo1';
  const isMypage = pathname.startsWith('/mypage');

  const handleTabClick = (
    e: React.MouseEvent,
    active: boolean,
    scrollToTop: boolean,
  ) => {
    if (!active) return;
    e.preventDefault();
    if (!scrollToTop) return;
    const main = document.querySelector('main');
    main?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // navMode='reload'일 때 `Link` 대신 절대경로 `<a>`를 써서 react-router basename을 우회한다
  // (props 참고). style/onClick 시그니처는 Link와 동일하게 맞춰 아래 JSX를 그대로 재사용한다.
  const NavAnchor = ({
    to,
    children,
    ...rest
  }: React.PropsWithChildren<
    { to: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>
  >) =>
    navMode === 'reload' ? (
      <a href={to} {...rest}>
        {children}
      </a>
    ) : (
      <Link to={to} discover="none" {...rest}>
        {children}
      </Link>
    );

  const textStyle = (active: boolean): React.CSSProperties => ({
    fontSize: 17,
    fontWeight: 700,
    lineHeight: '20px',
    textAlign: 'center',
    whiteSpace: 'nowrap',
    textDecoration: 'none',
    color: active ? '#363636' : '#767676',
    opacity: active ? 1 : 0.52,
  });

  const navContent = (
    <nav
      ref={navRef}
      className="app-navigation pb-safe-bottom"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        backgroundColor: '#fff',
        borderTop: '1px solid rgba(133, 137, 160, 0.12)',
        borderRadius: `${APP_NAV_BORDER_RADIUS}px ${APP_NAV_BORDER_RADIUS}px 0 0`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px 28px',
          height: APP_NAV_HEIGHT,
          boxSizing: 'border-box',
        }}
      >
        {/* 좌측: 텍스트 탭 그룹 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <NavAnchor
            to="/"
            style={textStyle(isHome)}
            onClick={(e) => handleTabClick(e, isHome, true)}
          >
            shell
          </NavAnchor>
          <NavAnchor
            to="/demo1"
            style={textStyle(isDemo1)}
            onClick={(e) => handleTabClick(e, isDemo1, true)}
          >
            demo1
          </NavAnchor>
          <NavAnchor
            to="/demo2"
            style={textStyle(isMap)}
            onClick={(e) => handleTabClick(e, isMap, false)}
          >
            demo2
          </NavAnchor>
        </div>

        {/* 우측: 프로필 원형 */}
        <NavAnchor
          to={isLogin ? '/mypage' : buildLoginHref(currentPath)}
          data-mypage-trigger=""
          onClick={(e) => handleTabClick(e, isMypage, true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 40,
            height: 40,
            borderRadius: 9999,
            background: '#F3F3F3',
            border: '1px solid rgba(0,0,0,0.06)',
            boxSizing: 'border-box',
            overflow: 'hidden',
            flexShrink: 0,
            textDecoration: 'none',
          }}
        >
          {isLogin && user?.profileImage ? (
            <img
              src={convertImageUrl(user.profileImage, 100) ?? undefined}
              width={40}
              height={40}
              alt={user.nickName ?? 'profile'}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 9999,
                objectFit: 'cover',
              }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 14.2561 4.9352 16.2927 6.4375 17.7471C7.32838 15.5495 9.48285 14 12 14C14.517 14 16.6706 15.5497 17.5615 17.7471C19.0641 16.2927 20 14.2563 20 12ZM12 16C10.1367 16 8.57006 17.2746 8.12598 18.999C9.27397 19.6358 10.5942 20 12 20C13.4055 20 14.7252 19.6355 15.873 18.999C15.4289 17.2747 13.8632 16 12 16ZM13 10C13 9.44772 12.5523 9 12 9C11.4477 9 11 9.44772 11 10C11 10.5523 11.4477 11 12 11C12.5523 11 13 10.5523 13 10ZM22 12C22 15.4716 20.2298 18.5283 17.5439 20.3213C17.5287 20.3319 17.513 20.3418 17.4971 20.3516C15.9195 21.3921 14.0312 22 12 22C9.96849 22 8.07971 21.3923 6.50195 20.3516C6.48606 20.3418 6.47034 20.3319 6.45508 20.3213C3.76963 18.5283 2 15.4713 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM15 10C15 11.6569 13.6569 13 12 13C10.3431 13 9 11.6569 9 10C9 8.34315 10.3431 7 12 7C13.6569 7 15 8.34315 15 10Z"
                fill="#363636"
              />
            </svg>
          )}
        </NavAnchor>
      </div>
    </nav>
  );

  return navContent;
}
