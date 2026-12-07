import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './toast.css';
import { toastTransition } from './transition';
import { TOAST_DEFAULT_DURATION_MS } from './showToast';

/**
 * 사전 설정된 공통 ToastContainer.
 *
 * 배치 원칙:
 * - shell 통합 모드: `apps/shell/src/routes/layout.tsx` 의 `#app-frame` 직속에 단 1개만 마운트.
 * - standalone 개발: `!window.__MF_PROJECT_SHELL__` 가드로 각 앱 bootstrap 에서 마운트.
 *
 * 위치:
 * - 헤더 top (env(safe-area-inset-top)) 에서 6px 아래
 * - 좌우 12px margin, 최대 너비 min(100vw-24px, 1024px-24px)
 * - z-index 10000 (헤더·모달 위)
 *
 * 스태킹:
 * - limit 없음 — showToast() 헬퍼가 최대 3개를 직접 관리.
 */
export function AfToastContainer() {
  return (
    <ToastContainer
      /*
       * top-left 베이스: top-center 가 적용하는 transform:translateX(-50%) 간섭 방지.
       * 실제 위치는 .af-toast-container CSS (!important) 가 전담.
       */
      position="top-left"
      className="af-toast-container"
      toastClassName="af-toast"
      autoClose={TOAST_DEFAULT_DURATION_MS}
      closeButton={false}
      hideProgressBar
      transition={toastTransition}
      newestOnTop={false}
      icon={false}
      theme="light"
    />
  );
}
