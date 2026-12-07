import type { ModuleFederationRuntimePlugin } from '@module-federation/modern-js-v3/runtime';

/**
 * 서버측 MF host가 리모트 manifest를 fetch하다 실패해도 shell 서버 프로세스가 죽지 않도록
 * 막는 최소 방어 런타임 플러그인. errorLoadRemote 3개 lifecycle의 세부 동작은 modern-js
 * 스킬 참고. `@module-federation/modern-js-v3/runtime`에서 타입만(import type) 가져오고
 * `@module-federation/bridge-react` 등 무거운 패키지는 import하지 않는 자체완결 플레인
 * 객체라 MF 런타임 부트스트랩 시점에 안전하다.
 */
// errorLoadRemote 경고 홍수 방지: (lifecycle, remote) 조합당 1회만 출력.
// 전량 출력이 필요하면 MF_DEBUG=true.
const warnedKeys = new Set<string>();

function manifestFetchGuardPlugin(): ModuleFederationRuntimePlugin {
  return {
    name: 'manifest-fetch-guard-plugin',
    errorLoadRemote(args) {
      const { id, error, lifecycle, remote } = args;
      const reason = error instanceof Error ? error.message : String(error);

      const warnKey = `${lifecycle}:${remote?.name ?? id}`;
      if (process.env.MF_DEBUG === 'true' || !warnedKeys.has(warnKey)) {
        warnedKeys.add(warnKey);
        console.warn(
          `[MF][manifestFetchGuard] remote 로드 실패 — lifecycle=${lifecycle}, id=${id}, ` +
            `remote=${remote?.name ?? 'unknown'}: ${reason}`,
        );
      }

      if (lifecycle === 'afterResolve') {
        // manifest fetch/parse 실패 시 shell 서버가 죽지 않도록 최소 유효 manifest를 반환한다
        // (generateSnapshotFromManifest가 요구하는 필드 스키마 상세: modern-js 스킬 참고).
        return {
          metaData: {
            remoteEntry: { path: '', name: '__mf_offline_stub__.js', type: 'global' },
            buildInfo: { buildVersion: '' },
            globalName: `${remote?.name ?? 'unknown'}_offline`,
            publicPath: '',
          },
          exposes: [],
          shared: [],
        };
      }

      if (lifecycle === 'beforeRequest') {
        // beforeRequest 훅 자체가 던진 에러. id만 돌려주면 정상 흐름이 이어진다.
        return { id, options: args.options };
      }

      // 'beforeLoadShare' | 'onLoad' — 원래 에러를 그대로 전파한다(undefined 반환, 이유는
      // 상단 JSDoc/modern-js 스킬 참고). 상위 호출부의 기존 가드가 이어받는다.
      return undefined;
    },
  };
}

export default manifestFetchGuardPlugin;
