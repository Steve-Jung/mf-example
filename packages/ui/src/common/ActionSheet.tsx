'use client';
import { createPortal } from 'react-dom';
import { useEffect } from 'react';
import { useState } from 'react';

// #app-frame(max-w-frame-tablet)과 동일 폭 — 시트가 프레임 바깥 회색 여백까지 덮으면 안 된다
const FRAME_MAX_WIDTH_PX = 1024;

const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const SHEET_OPEN_MS = 260;
const SHEET_CLOSE_MS = 320;

export interface ActionSheetOption {
  id: string;
  label: string;
  /** 라벨 아래 보조 라인(주소 등) */
  sublabel?: string;
  selected?: boolean;
  disabled?: boolean;
}

export interface ActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** 없으면 X만 있는 헤더 */
  title?: string;
  options: ActionSheetOption[];
  /** 하단 확정 버튼 없이 행 클릭이 바로 동작한다 */
  onSelect: (id: string) => void;
  zIndex?: number;
  emptyText?: string;
}

function IconCheck() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M3.75 9.75L7.5 13.5L14.25 5.25"
        stroke="#6433DF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconClose() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 4L14 14M14 4L4 14"
        stroke="#1A1A1A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 공용 옵션 선택 바텀시트 — 게시물 더보기(신고/차단/숨기기/수정/삭제) 메뉴와 동일한 룩앤필.
 * 드롭다운 대신 이 시트를 쓰는 것이 이 프로젝트의 선택 UI 컨벤션이다.
 *
 * position:fixed 전면 UI라 프레임 최대 폭(1024) 컬럼 안에만 렌더해야 한다 —
 * 딤·시트는 그 컬럼 기준 absolute로 배치한다.
 */
export function ActionSheet({
  isOpen,
  onClose,
  title,
  options,
  onSelect,
  zIndex = 200,
  emptyText,
}: ActionSheetProps) {
  // 닫힘 트랜지션이 끝난 뒤 DOM에서 제거한다
  const [mounted, setMounted] = useState(isOpen);
  // 마운트 직후 닫힌 위치에서 시작해야 다음 프레임 전환이 transition 대상이 된다
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      // 단일 rAF는 닫힌 프레임이 페인트되기 전에 실행돼 전환이 생략된다
      let innerId = 0;
      const outerId = requestAnimationFrame(() => {
        innerId = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(outerId);
        cancelAnimationFrame(innerId);
      };
    }
    setVisible(false);
    const timer = setTimeout(() => setMounted(false), SHEET_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!mounted) return null;
  if (typeof document === 'undefined') return null;

  const duration = visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: FRAME_MAX_WIDTH_PX,
          height: '100%',
          overflow: 'hidden',
          pointerEvents: 'auto',
        }}
      >
        <div
          aria-hidden="true"
          onClick={onClose}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            opacity: visible ? 1 : 0,
            transition: `opacity ${duration}ms ${SHEET_EASE}`,
          }}
        />
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            background: '#fff',
            borderRadius: '8px 8px 0 0',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transform: visible ? 'translateY(0)' : 'translateY(100%)',
            transition: `transform ${duration}ms ${SHEET_EASE}`,
          }}
        >
          <div className="flex shrink-0 items-center justify-between pb-[12px] pl-[24px] pr-[20px] pt-[24px]">
            <span className="text-[18px] font-bold text-[#363636]">
              {title ?? ''}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="flex h-[22px] w-[18px] items-center justify-center outline-none focus:outline-none focus-visible:outline-none"
            >
              <IconClose />
            </button>
          </div>

          <div
            className="overflow-y-auto px-[24px]"
            style={{
              maxHeight: '60vh',
              paddingBottom: 'calc(24px + env(safe-area-inset-bottom))',
            }}
          >
            {options.length === 0 ? (
              <p className="py-[18px] text-[15px] font-normal text-[#767676]">
                {emptyText ?? '항목이 없습니다.'}
              </p>
            ) : (
              options.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={option.disabled}
                  onClick={() => onSelect(option.id)}
                  className={`flex w-full items-center justify-between gap-x-[10px] py-[18px] text-left active:bg-gray-50 ${
                    index < options.length - 1
                      ? 'border-b border-[#EEEEEE]'
                      : ''
                  } ${option.disabled ? 'opacity-40' : ''}`}
                >
                  <span className="flex min-w-0 flex-col gap-[2px]">
                    <span
                      className={`truncate text-[16px] tracking-[-0.02em] ${
                        option.selected
                          ? 'font-bold text-[#6433DF]'
                          : 'font-medium text-[#363636]'
                      }`}
                    >
                      {option.label}
                    </span>
                    {option.sublabel && (
                      <span className="truncate text-[13px] font-normal text-[#767676]">
                        {option.sublabel}
                      </span>
                    )}
                  </span>
                  {option.selected && (
                    <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                      <IconCheck />
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
