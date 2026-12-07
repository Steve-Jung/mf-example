import { toast } from 'react-toastify';
import type { Id } from 'react-toastify';
import { Toast } from './Toast';
import type { ToastVariant } from './Toast';
import { toastTransition } from './transition';

/** 토스트 자동 닫힘 기본값 — 안내 한 줄을 읽기에 3초는 길다 */
export const TOAST_DEFAULT_DURATION_MS = 1600;

export interface ShowToastOptions {
  /** 레이아웃 variant. 기본값: 'center' */
  type?: ToastVariant;
  /** 본문 메시지 */
  message: string;
  /** chat variant — 보낸 사람 이름 */
  name?: string;
  /** chat variant — 아바타 이미지 URL */
  image?: string;
  /**
   * link·chat variant — 전체 클릭 시 동작.
   * 제공 시 화살표 아이콘이 노출되고 전체 pill 이 클릭 가능해짐.
   */
  onClick?: () => void;
  /** 자동 닫힘 시간(ms). 기본값: TOAST_DEFAULT_DURATION_MS */
  duration?: number;
}

/**
 * 활성 토스트 ID 추적 배열.
 * showToast 가 호출될 때 3개 초과면 가장 오래된 것을 먼저 제거.
 *
 * Module 스코프로 관리 → react-toastify 싱글톤과 1:1 동기화.
 */
const activeIds: Id[] = [];

/**
 * 공통 토스트 헬퍼.
 *
 * @example
 * // 중앙 안내
 * showToast({ message: '주소가 복사되었습니다.' });
 *
 * @example
 * // 클릭 가능한 링크형 (화살표 노출)
 * showToast({ type: 'link', message: '마이페이지로 이동', onClick: () => navigate('/mypage') });
 *
 * @example
 * // 닫기 버튼 포함
 * showToast({ type: 'closable', message: '임시저장 되었습니다.' });
 *
 * @example
 * // 채팅 알림 (아바타 + 이름)
 * showToast({ type: 'chat', message: '사진을 보냈습니다.', name: '홍길동', image: '...url', onClick: () => ... });
 */
export function showToast({
  type = 'center',
  message,
  name,
  image,
  onClick,
  duration = TOAST_DEFAULT_DURATION_MS,
}: ShowToastOptions): Id {
  /* 3개 초과 시 가장 오래된 토스트 즉시 제거 */
  if (activeIds.length >= 3) {
    const oldest = activeIds.shift();
    if (oldest != null) {
      toast.dismiss(oldest);
    }
  }

  /* toastId 를 클로저로 참조 — dismiss 후 onClose 정리에 사용 */
  let toastId: Id;

  const handleClose = () => {
    toast.dismiss(toastId);
  };

  toastId = toast(
    <Toast
      type={type}
      message={message}
      name={name}
      image={image}
      onClick={onClick}
      onClose={handleClose}
    />,
    {
      autoClose: duration,
      closeButton: false,
      hideProgressBar: true,
      transition: toastTransition,
      icon: false,
      onClose: () => {
        /* 타임아웃·dismiss 등 모든 닫힘 경로에서 추적 배열 정리 */
        const idx = activeIds.indexOf(toastId);
        if (idx !== -1) {
          activeIds.splice(idx, 1);
        }
      },
    },
  );

  activeIds.push(toastId);
  return toastId;
}
