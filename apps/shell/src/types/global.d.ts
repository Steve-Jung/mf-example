export {};

declare module '*.css';

declare global {
  interface Window {
    // Shell 모드 플래그 — routes/layout.tsx가 설정, demo1 등 원격 서비스가
    // 자체 헤더 렌더를 차단할 때 읽음(packages/ui/AppErrorBoundary, apps/demo2 등에서도 참조).
    __MF_PROJECT_SHELL__?: boolean;
  }
}
