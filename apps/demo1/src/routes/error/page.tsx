'use client';

import { useSearchParams } from '@modern-js/runtime/router';
import { useHeaderStore } from '@/store';
import { useEffect } from 'react';
import { useEventHandler } from '@/hooks/useEventHandler';
import logoGraySvg from '@img/logo_gray.svg';

export default function Page() {
  const { setHeader } = useHeaderStore(); // 헤더 정보
  const { onClose, onLoading } = useEventHandler(); // 앱 핸들러 Hook

  const [searchParams] = useSearchParams();
  const errorMessage =
    searchParams.get('msg') || '알 수 없는 오류가 발생했습니다.';

  useEffect(() => {
    // 헤더 정보
    setHeader({
      isShow: false,
    });

    onLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeader]);

  return (
    <div
      id="content-fixed"
      className="flex items-center justify-center w-full min-h-screen"
    >
      <div id="subpage-content" className="w-full">
        <div className="inner py-5">
          <div className="text-gray-400 leading-normal text-center">
            <img
              src={logoGraySvg}
              className="block w-[85px] mx-auto text-center"
              alt="MF Project 로고"
              width={100}
              height={100}
            />
            <p className="mt-4 text-sm font-semibold">
              장애가 발생되었습니다. <br />
              잠시 후 다시 시도해주세요.
            </p>
            <p className="mt-2 font-medium text-[13px]">
              오류내용 : {errorMessage}
            </p>
          </div>
          <div className="flex flex-col gap-3 w-full mt-8">
            <button
              className="block w-2/3 mx-auto btn btn-sm btn-fill-gray rounded-full"
              onClick={() => onClose('all')}
            >
              홈으로 가기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
