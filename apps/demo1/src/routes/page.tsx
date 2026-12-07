'use client';
import { useEffect } from 'react';
import { OVERLAY_OPEN } from '@mf-project/ui';
import { setStackParam } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { useHeaderStore } from '@/store';

// SEO 는 shell 이 소유한다 — 이 컴포넌트는 loader 없이 화면만 렌더해야 shell 로 재조회가 새지 않는다
export default function Page() {
  const { setHeader } = useHeaderStore();
  const openOverlay = useOverlayNavigate();

  useEffect(() => {
    setHeader({ isShow: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (key: string, value: string) =>
    openOverlay((prev) => setStackParam(prev, key, value));

  return (
    <div className="flex flex-col gap-6 px-5 py-8 font-pretendard text-[#20272F]">
      <section className="flex flex-col gap-2">
        <h1 className="text-[22px] font-bold">Demo 1</h1>
        <p className="text-[14px] leading-[1.6] text-[#434448]">
          shell 이 Module Federation 으로 불러온 리모트 화면입니다. 아래에서
          모달을 열면 URL 쿼리에 순서대로 쌓이고, 쌓인 순서가 곧 화면의 겹침
          순서가 됩니다.
        </p>
      </section>

      <button
        type="button"
        onClick={() => open('eventList', OVERLAY_OPEN)}
        className="h-[48px] rounded-[8px] bg-[#20272F] text-[15px] font-semibold text-white"
      >
        이벤트 목록 열기 →
      </button>
      <button
        type="button"
        onClick={() => open('type1', '101')}
        className="h-[48px] rounded-[8px] border border-[#20272F] text-[15px] font-semibold"
      >
        상품 상세 바로 열기 →
      </button>
      <button
        type="button"
        onClick={() => open('reports', 'latest')}
        className="h-[48px] rounded-[8px] border border-[#20272F] text-[15px] font-semibold"
      >
        전체 소식 목록 열기 →
      </button>
    </div>
  );
}
