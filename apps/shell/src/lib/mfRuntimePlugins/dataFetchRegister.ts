import type { ModuleFederationRuntimePlugin } from '@module-federation/modern-js-v3/runtime';
// injectDataFetch는 @module-federation/bridge-react의 경량 서브패스(data-fetch-utils)에서
// 가져온다 — react-dom eager 평가를 부르는 `/base`를 거치지 않아 크래시 벡터가 없다
// (상세: modern-js 스킬 참고). 그 외 로직은 무거운 import 없이 순수 인라인한다.
import { injectDataFetch } from '@module-federation/bridge-react/data-fetch-utils';

/**
 * MF 자동 data-fetch 등록 플러그인 (금지된 autoFetchDataPlugin의 안전 복제 — 상세: modern-js
 * 스킬 참고). manifestFetchGuard.ts와 동일하게 무거운 런타임 의존성 없이 globalThis만 조작한다.
 */

// utils-*.mjs 상수 (인라인)
const DATA_FETCH_IDENTIFIER = 'data';
const DATA_FETCH_CLIENT_SUFFIX = '.client';
const SEPARATOR = ':';
// MF_DATA_FETCH_TYPE: FETCH_SERVER=1, FETCH_CLIENT=2 / MF_DATA_FETCH_STATUS: AWAIT=0
const FETCH_SERVER = 1;
const FETCH_CLIENT = 2;
const STATUS_AWAIT = 0;

type DataFetchMapItem = [Array<unknown>, unknown, number];

// utils-*.mjs composeKeyWithSeparator 복제
function composeKeyWithSeparator(...args: Array<string | undefined>): string {
  if (!args.length) return '';
  return args.reduce<string>((sum, cur) => {
    if (!cur) return sum;
    if (!sum) return cur;
    return `${sum}${SEPARATOR}${cur}`;
  }, '');
}

interface DataFetchInfo {
  dataFetchName: string;
  dataFetchId: string;
  dataFetchKey: string;
}

// utils-*.mjs getDataFetchInfo 복제 (remoteSnapshot.modules에 `.data` 모듈이 실재해야만 반환)
function getDataFetchInfo(params: {
  name: string;
  alias?: string;
  id: string;
  remoteSnapshot: { modules?: Array<{ moduleName: string }> };
}): DataFetchInfo | undefined {
  const { name, alias, id, remoteSnapshot } = params;
  if (!remoteSnapshot || !('modules' in remoteSnapshot) || !remoteSnapshot.modules) {
    return undefined;
  }
  const regex = new RegExp(`^${name}(/[^/].*|)$`);
  const nameOrAlias = regex.test(id) ? name : alias || name;
  const expose = id.replace(nameOrAlias, '');
  let dataFetchName = '';
  let dataFetchId = '';
  let dataFetchKey = '';
  if (expose.startsWith('/')) {
    dataFetchName = `${expose.slice(1)}.${DATA_FETCH_IDENTIFIER}`;
    dataFetchId = `${id}.${DATA_FETCH_IDENTIFIER}`;
    dataFetchKey = `${name}${expose}.${DATA_FETCH_IDENTIFIER}`;
  } else if (expose === '') {
    dataFetchName = DATA_FETCH_IDENTIFIER;
    dataFetchId = `${id}/${DATA_FETCH_IDENTIFIER}`;
    dataFetchKey = `${name}/${DATA_FETCH_IDENTIFIER}`;
  } else {
    return undefined;
  }
  if (!dataFetchName || !dataFetchId || !dataFetchKey) {
    return undefined;
  }
  if (!remoteSnapshot.modules.find((module) => module.moduleName === dataFetchName)) {
    return undefined;
  }
  return { dataFetchName, dataFetchId, dataFetchKey };
}

// utils-*.mjs isDataLoaderExpose 복제
function isDataLoaderExpose(exposeKey: string): boolean {
  return exposeKey.endsWith(DATA_FETCH_IDENTIFIER) || exposeKey.endsWith(DATA_FETCH_CLIENT_SUFFIX);
}

// utils-*.mjs loadDataFetchModule 복제 — 리모트 `.data` 모듈을 로드해 fetchData 함수를 반환
function loadDataFetchModule(instance: { loadRemote: (id: string) => Promise<unknown> }, id: string) {
  return instance.loadRemote(id).then((m) => {
    if (
      m &&
      typeof m === 'object' &&
      'fetchData' in m &&
      typeof (m as { fetchData: unknown }).fetchData === 'function'
    ) {
      return (m as { fetchData: unknown }).fetchData;
    }
    throw new Error(`fetchData not found in remote ${id}`);
  });
}

function dataFetchRegisterPlugin(): ModuleFederationRuntimePlugin {
  // autoFetchData가 팩토리에서 하는 것과 동일: 맵 초기화 + _mfDataFetch push 오버라이드.
  // injectDataFetch는 서버가 직렬화해 넣은 data-fetch 결과를 클라 맵으로 흡수해(non-CSR 경로에서
  // pending promise를 resolve) hydration 데이터 재사용을 성립시킨다(서버에서는 no-op).
  const g = globalThis as typeof globalThis & {
    __MF_DATA_FETCH_MAP__?: Record<string, DataFetchMapItem>;
  };
  g.__MF_DATA_FETCH_MAP__ || (g.__MF_DATA_FETCH_MAP__ = {});
  injectDataFetch();

  return {
    name: 'mf-data-fetch-register',
    // lazy-load-component-plugin-*.mjs의 autoFetchData().afterLoadSnapshot 를 1:1 복제.
    afterLoadSnapshot(args) {
      const a = args as unknown as {
        id?: string;
        moduleInfo: { name: string; alias?: string };
        remoteSnapshot?: {
          modules?: Array<{ moduleName: string }>;
          ssrRemoteEntry?: unknown;
        };
        host: { name: string; options: { version?: string }; loadRemote: (id: string) => Promise<unknown> };
      };
      // 서버(Node)에서는 이 훅을 완전히 no-op으로 만든다 — 서버 eager 분기가 `.data` 사이드카를
      // 브라우저 전용 청크로 loadRemote()하려다 크래시한다(상세: modern-js 스킬 참고). shell은
      // 더 이상 리모트 라우트를 서버에서 소유하지 않는다 — 각 서비스가 자기 `page.data.ts`
      // loader로 자체 데이터를 조달하므로(예: apps/demo2/src/routes/page.data.ts) 이 서버 시드에
      // 의존하지 않는다. 클라이언트 경로는 그대로 둔다.
      if (typeof window === 'undefined') return args;

      const { id, moduleInfo, remoteSnapshot, host } = a;
      if (typeof id === 'string' && isDataLoaderExpose(id)) return args;
      if (!remoteSnapshot || !id || !('modules' in remoteSnapshot)) return args;

      const { name, alias } = moduleInfo;
      const dataFetchInfo = getDataFetchInfo({ name, alias, id, remoteSnapshot });
      if (!dataFetchInfo) return args;

      const { dataFetchId, dataFetchName, dataFetchKey } = dataFetchInfo;
      const dataFetchMapKey = composeKeyWithSeparator(dataFetchKey, host.name, host.options.version);
      if (!dataFetchMapKey) return args;

      const map = g.__MF_DATA_FETCH_MAP__!;
      if (map[dataFetchMapKey]) return args;

      const hasSSRAsset = Boolean(remoteSnapshot.ssrRemoteEntry);
      const hasDataFetchClient = Boolean(
        remoteSnapshot.modules?.find((module) => module.moduleName === `${dataFetchName}${DATA_FETCH_CLIENT_SUFFIX}`),
      );
      const downgradeType = hasDataFetchClient ? FETCH_CLIENT : hasSSRAsset ? FETCH_SERVER : FETCH_CLIENT;

      let finalDataFetchId = dataFetchId;
      // isServerEnv() === (typeof window === 'undefined'). 클라에서만 client-suffix 보정.
      if (typeof window !== 'undefined') {
        finalDataFetchId =
          downgradeType === FETCH_CLIENT
            ? hasDataFetchClient
              ? `${dataFetchId}${DATA_FETCH_CLIENT_SUFFIX}`
              : dataFetchId
            : dataFetchId;
      }

      const getDataFetchGetter = () => loadDataFetchModule(host, finalDataFetchId);
      const dataFetchFnItem: Array<unknown> = [getDataFetchGetter, downgradeType];
      // isCSROnly() === (window._SSR_DATA === undefined). 서버 또는 순수 CSR이면 미리 getter 실행.
      const isCSROnly =
        typeof window !== 'undefined' && (window as unknown as { _SSR_DATA?: unknown })._SSR_DATA === undefined;
      if (typeof window === 'undefined' || isCSROnly) {
        dataFetchFnItem.push(getDataFetchGetter());
      }

      map[dataFetchMapKey] = [dataFetchFnItem, undefined, STATUS_AWAIT];
      return args;
    },
  };
}

export default dataFetchRegisterPlugin;
