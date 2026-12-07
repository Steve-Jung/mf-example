import { useEffect, useState } from 'react';
import { useRouteError } from '@modern-js/runtime/router';
import { RetryScreen } from '@mf-project/ui';
import {
  IS_AUTO_RECOVERY_ENABLED,
  isStaleChunkError,
  recoverFromStaleChunk,
} from '@/lib/staleChunkRecovery';

// 라우트 렌더 중 터진 에러를 잡는 관례 파일 — 없으면 react-router 기본 화면(스택 노출)이 뜬다.
export default function ErrorBoundary() {
  const error = useRouteError();

  // 첫 렌더부터 복구 여부가 정해져야 에러 화면이 한 프레임도 스치지 않는다
  const [recovering, setRecovering] = useState(
    () => IS_AUTO_RECOVERY_ENABLED && isStaleChunkError(error),
  );

  useEffect(() => {
    if (!recovering) return;
    if (!recoverFromStaleChunk()) setRecovering(false);
  }, [recovering]);

  useEffect(() => {
    console.error('[route error]', error);
  }, [error]);

  if (recovering) return null;

  // 개발 중에는 원인을 봐야 하므로 그대로 드러낸다
  if (!IS_AUTO_RECOVERY_ENABLED) {
    const detail =
      error instanceof Error
        ? `${error.name}: ${error.message}\n\n${error.stack ?? ''}`
        : JSON.stringify(error, null, 2);
    return (
      <div className="p-5">
        <h1 className="text-[18px] font-semibold text-[#363636]">
          Route Error (dev only)
        </h1>
        <pre className="mt-3 whitespace-pre-wrap break-all text-[12px] leading-[18px] text-[#767676]">
          {detail}
        </pre>
      </div>
    );
  }

  return (
    <RetryScreen
      onRetry={() => window.location.reload()}
      title="화면을 불러오지 못했어요"
      description={'잠시 문제가 발생했어요.\n다시 시도해 주세요.'}
    />
  );
}
