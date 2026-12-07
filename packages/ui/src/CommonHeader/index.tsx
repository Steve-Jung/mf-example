'use client';

import { AfLogo } from '../AfLogo';

export const APP_HEADER_HEIGHT = 45;

interface CommonHeaderProps {
  onSearchClick?: () => void;
}

export function CommonHeader({ onSearchClick }: CommonHeaderProps) {
  return (
    <div
      className="shrink-0 pt-safe-top"
      style={{
        backgroundColor: 'var(--header-safe-bg, #FFFFFF)',
        transition: 'background-color 300ms ease-out',
      }}
    >
      <header
        className="flex items-center justify-between px-5"
        style={{ height: `${APP_HEADER_HEIGHT}px` }}
      >
        <AfLogo />
        {onSearchClick && (
          <button
            type="button"
            onClick={onSearchClick}
            className="flex items-center justify-center"
            aria-label="검색"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="11" cy="11" r="7" stroke="#363636" strokeWidth="2" />
              <path
                d="M16.5 16.5L21 21"
                stroke="#363636"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </header>
    </div>
  );
}

export default CommonHeader;
