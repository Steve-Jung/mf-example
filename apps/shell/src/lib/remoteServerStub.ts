// moduleFederationPlugin({ ssr: false }) 상태에서는 서버 컴파일러에 MF 플러그인 자체가
// 등록되지 않는다(@module-federation/modern-js-v3 cli/ssrPlugin.js — enableSSR=false면
// ModuleFederationPlugin을 서버 chain에 아예 적용하지 않고 setup을 조기 return한다).
// 그 결과 서버 번들에 포함되는 ServiceOutlet.tsx/useRemoteWarmup.ts의
// `import('demo2Service/Demo2App')` 같은 리모트 lazy import 구문을 번들러가 MF 특수 처리 대상으로
// 인식하지 못해 "Can't resolve" 빌드 에러를 낸다. 이 두 파일은 항상 isClient 가드 뒤에서만
// 실제로 그 import를 실행하므로(서버에서는 도달 불가), 서버 컴파일러에게는 이 스텁으로
// alias해 빌드 시점 resolve만 통과시키면 충분하다 — 런타임 동작에는 전혀 영향 없다.
export default function RemoteServerStub() {
  return null;
}
