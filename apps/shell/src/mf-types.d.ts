declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.mp4' {
  const src: string;
  export default src;
}
declare module '*.webm' {
  const src: string;
  export default src;
}
declare module '*.webp' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}

// Remote module 타입 선언 — add-service 스크립트가 자동으로 추가
declare module 'demo2Service/Demo2App' {
  const Component: React.ComponentType;
  export default Component;
}

declare module 'demo1Service/Demo1App' {
  const Component: React.ComponentType;
  export default Component;
}
// [add-service-types]
