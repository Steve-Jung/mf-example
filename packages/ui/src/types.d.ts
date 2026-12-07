// 빌드타임 env는 소비 앱이 주입한다 — 패키지 단독 타입체크에도 선언이 필요하다
declare const process: {
  env: Record<string, string | undefined>;
};

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.gif' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}
