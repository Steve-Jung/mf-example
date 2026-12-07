export type ToastVariant = 'center' | 'link' | 'closable' | 'chat';

export interface ToastProps {
  /** 레이아웃 variant */
  type?: ToastVariant;
  /** 본문 메시지 */
  message: string;
  /** chat variant — 보낸 사람 이름 */
  name?: string;
  /** chat variant — 아바타 이미지 URL */
  image?: string;
  /** link·chat variant — 전체 영역 클릭 시 동작 (페이지 이동 등) */
  onClick?: () => void;
  /** closable·chat variant — 닫기 버튼 클릭 시 동작 */
  onClose?: () => void;
}

/** 토스트 우측 화살표 아이콘 (Figma chevron 7×12) */
const ChevronIcon = () => (
  <svg
    width="7"
    height="12"
    viewBox="0 0 7 12"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
    aria-hidden="true"
  >
    <path
      d="M0.472552 0.462896C0.694663 0.245319 1.05537 0.245319 1.27748 0.462896L6.52748 5.60575C6.74959 5.82333 6.74959 6.17668 6.52748 6.39426L1.27748 11.5371C1.05537 11.7547 0.694663 11.7547 0.472552 11.5371C0.250442 11.3195 0.250442 10.9662 0.472552 10.7486L5.32009 6.00001L0.472552 1.2514C0.250442 1.03382 0.250442 0.680474 0.472552 0.462896Z"
      fill="white"
    />
  </svg>
);

/** 공통 pill 베이스 클래스 */
const PILL_BASE = 'w-full rounded-[4px] bg-[#1A1A1A]';

/** 텍스트 기본 클래스 (Pretendard 15/400, lh≈17.9) */
const TEXT_BASE = 'text-white text-[15px] font-normal leading-[17.9px] whitespace-pre-wrap';

/**
 * AfToast — Figma `Toast` COMPONENT_SET 구현체
 *
 * `showToast()` 헬퍼를 통해 사용. 직접 렌더할 경우 react-toastify 의
 * `closeToast` prop 은 showToast 가 주입하는 `onClose` 로 대체됨.
 */
export function Toast({ type = 'center', message, name, image, onClick, onClose }: ToastProps) {
  /* ── center: 중앙정렬 텍스트 (다중행 가능) ── */
  if (type === 'center') {
    return (
      <div className={`${PILL_BASE} px-[18px] py-[18px] flex items-center justify-center`}>
        <p className={`${TEXT_BASE} text-center`}>{message}</p>
      </div>
    );
  }

  /* ── link: 좌측 텍스트 + 우측 화살표 (전체 클릭 가능) ── */
  if (type === 'link') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${PILL_BASE} px-[18px] py-[18px] flex items-center gap-[15px] w-full active:opacity-70 transition-opacity`}
      >
        <p className={`${TEXT_BASE} flex-1 text-left`}>{message}</p>
        <ChevronIcon />
      </button>
    );
  }

  /* ── closable: 좌측 텍스트 + 닫기 버튼 (space-between) ── */
  if (type === 'closable') {
    return (
      <div className={`${PILL_BASE} px-[16px] py-[18px] flex items-center gap-[10px] justify-between`}>
        <p className={`${TEXT_BASE} flex-1`}>{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="text-white text-[14px] font-medium leading-[16.7px] shrink-0 active:opacity-70 transition-opacity"
        >
          닫기
        </button>
      </div>
    );
  }

  /* ── chat: 아바타 + 이름 + 메시지 + 닫기 + 화살표 ── */
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`${PILL_BASE} px-[18px] py-[18px] flex items-center gap-[15px] ${onClick ? 'cursor-pointer active:opacity-70 transition-opacity' : ''}`}
    >
      {/* 아바타 + 텍스트 영역 */}
      <div className="flex items-center gap-[12px] flex-1 min-w-0">
        {image && (
          <div className="w-[38px] h-[38px] rounded-[4px] overflow-hidden shrink-0">
            <img src={image} alt={name ?? ''} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="flex flex-col gap-[2px] flex-1 min-w-0">
          {name && (
            <span className="text-white text-[15px] font-semibold leading-[17.9px] truncate">
              {name}
            </span>
          )}
          <span className={`${TEXT_BASE} truncate`}>{message}</span>
        </div>
      </div>

      {/* 닫기 버튼 */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose?.();
        }}
        className="text-white text-[14px] font-medium leading-[17px] shrink-0 active:opacity-70 transition-opacity"
      >
        닫기
      </button>

      {/* 화살표 */}
      <ChevronIcon />
    </div>
  );
}
