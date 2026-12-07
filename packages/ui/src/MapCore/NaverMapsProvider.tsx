import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { loadNaverMapsScript } from './loadNaverMapsScript';

const MAX_LOAD_ATTEMPTS = 3;

export interface NaverMapsContextValue {
  ready: boolean;
  /** SDK 로드 상태. 'error' 시 지도 초기화 불가. */
  status: 'loading' | 'ready' | 'error';
  /** SDK 재로드를 수동으로 트리거한다. 시도 횟수를 초기화하고 다시 로드를 시작. */
  retry: () => void;
  /** clientId가 비어 있으면 true — 지도 대신 키 안내를 보여야 한다 */
  missingKey: boolean;
}

const NaverMapsContext = createContext<NaverMapsContextValue | null>(null);

interface NaverMapsProviderProps {
  clientId: string;
  children: ReactNode;
}

export function NaverMapsProvider({
  clientId,
  children,
}: NaverMapsProviderProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const attemptRef = useRef(0);
  const clientIdRef = useRef(clientId);
  clientIdRef.current = clientId;

  // refs로 load 함수 참조 — closure 안에서 최신 load를 항상 가리킬 수 있게.
  const loadRef = useRef<() => void>(() => {});

  const doLoad = useCallback(() => {
    const id = clientIdRef.current;
    if (!id) {
      setStatus('error');
      return;
    }
    setStatus('loading');
    loadNaverMapsScript(id)
      .then(() => {
        attemptRef.current = 0;
        setStatus('ready');
      })
      .catch((err) => {
        console.error('[NaverMaps] SDK 로드 실패:', err);
        const next = attemptRef.current + 1;
        attemptRef.current = next;
        if (next < MAX_LOAD_ATTEMPTS) {
          // 지수 백오프: 1차 재시도 1s, 2차 재시도 2s (콜드 스타트 흡수)
          const delay = next * 1_000;
          console.warn(
            `[NaverMaps] ${next}/${MAX_LOAD_ATTEMPTS - 1}회 재시도 — ${delay}ms 후`,
          );
          setTimeout(() => loadRef.current(), delay);
        } else {
          setStatus('error');
        }
      });
  }, []);

  loadRef.current = doLoad;

  const retry = useCallback(() => {
    attemptRef.current = 0;
    doLoad();
  }, [doLoad]);

  useEffect(() => {
    doLoad();
  }, [doLoad]);

  return (
    <NaverMapsContext
      value={{
        ready: status === 'ready',
        status,
        retry,
        missingKey: !clientId,
      }}
    >
      {children}
    </NaverMapsContext>
  );
}

export function useNaverMapsContext(): NaverMapsContextValue {
  const ctx = useContext(NaverMapsContext);
  if (!ctx)
    throw new Error('useNaverMaps는 NaverMapsProvider 안에서 사용해야 합니다.');
  return ctx;
}
