import { useEffect } from 'react';
import { useState } from 'react';
import { PostFrameOverlay } from '@mf-project/ui';

const SHEET_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const OPEN_MS = 260;
const CLOSE_MS = 320;

interface UnlinkConfirmModalProps {
  isOpen: boolean;
  /** "카카오" / "Apple" / "네이버" */
  providerName: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 소셜 연결해제 확인 모달 — WithdrawConfirmModal과 같은 중앙 카드(293px) 구조.
 * position:fixed 전면 UI라 프레임 최대 폭(1024) 컬럼 안에만 렌더해야 한다.
 */
export function UnlinkConfirmModal({
  isOpen,
  providerName,
  pending,
  onCancel,
  onConfirm,
}: UnlinkConfirmModalProps) {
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
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!mounted) return null;

  const duration = visible ? OPEN_MS : CLOSE_MS;

  return (
    <PostFrameOverlay zIndex={300}>
      <div
        aria-hidden="true"
        onClick={pending ? undefined : onCancel}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 300,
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
          inset: 0,
          zIndex: 301,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 24px',
        }}
      >
        <div
          className="w-full max-w-[293px] overflow-hidden rounded-[20px] bg-white"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(24px)',
            transition: `opacity ${duration}ms ${SHEET_EASE}, transform ${duration}ms ${SHEET_EASE}`,
          }}
        >
          <div className="h-[22px]" />

          <div className="flex flex-col gap-y-[16px] px-[24px] py-[12px]">
            <p className="text-[21px] font-semibold leading-[25px] tracking-[-0.63px] text-[#363636]">
              {providerName} 계정 연결을
              <br />
              해제하시겠습니까?
            </p>
            <p className="text-[14px] font-normal leading-[17px] tracking-[-0.28px] text-[#363636]">
              해제하면 {providerName} 계정으로는
              <br />
              로그인할 수 없습니다.
              <br />
              휴대폰 인증으로는 계속 로그인할 수 있어요.
            </p>
          </div>

          <div className="flex gap-[8px] px-[20px] pb-[24px] pt-[20px]">
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="h-[48px] flex-1 rounded-[4px] bg-[#32008C] text-[15px] font-semibold leading-[18px] tracking-[-0.3px] text-white disabled:opacity-40"
            >
              취소
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className="h-[48px] flex-1 rounded-[4px] bg-[#F3F3F3] text-[15px] font-semibold leading-[18px] tracking-[-0.3px] text-[#363636] disabled:opacity-40"
            >
              연결해제
            </button>
          </div>
        </div>
      </div>
    </PostFrameOverlay>
  );
}
