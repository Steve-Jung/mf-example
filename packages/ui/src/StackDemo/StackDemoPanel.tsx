'use client';
import { useLocation } from 'react-router';
import { isStackKey } from '../common/overlayStack';
import { SlideOverFadeIn } from '../common/SlideOverFadeIn';

// 스택 순서를 사람이 읽을 수 있게 보여 주려면 URL 키마다 이름이 있어야 한다
const STACK_LABELS: Record<string, string> = {
  eventList: '이벤트 목록',
  event: '이벤트 상세',
  type1: '상품 상세',
  type2: '상품 상세',
  type1Reports: '상품 소식 목록',
  ownerReport: '상품 소식 상세',
  reports: '전체 소식 목록',
  report: '소식 상세',
};

export interface StackDemoAction {
  label: string;
  onClick: () => void;
}

interface StackDemoPanelProps {
  /** 이 레이어가 URL 에서 쓰는 키 — 스택 목록에서 현재 위치를 표시한다 */
  paramKey: string;
  title: string;
  description?: string;
  actions?: StackDemoAction[];
  /** 목록형 레이어의 항목 */
  items?: StackDemoAction[];
}

export function StackDemoPanel({
  paramKey,
  title,
  description,
  actions = [],
  items = [],
}: StackDemoPanelProps) {
  const { pathname, search } = useLocation();
  const stack = [...new URLSearchParams(search).entries()].filter(([key]) =>
    isStackKey(key),
  );
  const currentIndex = stack.findIndex(([key]) => key === paramKey);

  return (
    <div className="flex flex-col gap-6 px-5 py-6 font-pretendard text-[#20272F]">
      <SlideOverFadeIn index={0} className="flex flex-col gap-1">
        <h2 className="text-[20px] font-bold">{title}</h2>
        {description && (
          <p className="text-[14px] text-[#434448]">{description}</p>
        )}
      </SlideOverFadeIn>

      {items.length > 0 && (
        <SlideOverFadeIn index={1}>
          <ul className="flex flex-col divide-y divide-[#e5e5e5] rounded-[8px] border border-[#e5e5e5]">
            {items.map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-[15px]"
                >
                  <span>{item.label}</span>
                  <span aria-hidden className="text-[#8a3dbd]">
                    →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </SlideOverFadeIn>
      )}

      <SlideOverFadeIn
        index={2}
        className="flex flex-col gap-2 rounded-[8px] bg-[#f6f6f6] p-4"
      >
        <h3 className="text-[14px] font-semibold">
          현재 스택 ({currentIndex + 1} / {stack.length})
        </h3>
        <ol className="flex flex-col gap-1 text-[14px]">
          {stack.map(([key, value], index) => (
            <li
              key={key}
              className={
                index === currentIndex
                  ? 'font-semibold text-[#8a3dbd]'
                  : 'text-[#434448]'
              }
            >
              {index === currentIndex ? '▶ ' : '   '}
              {index + 1}. {STACK_LABELS[key] ?? key}
              <span className="ml-2 font-mono text-[12px] opacity-70">
                ?{key}={value}
              </span>
            </li>
          ))}
        </ol>
        <p className="break-all font-mono text-[12px] text-[#434448]">
          URL {pathname}
          {search}
        </p>
      </SlideOverFadeIn>

      {actions.map((action, index) => (
        <SlideOverFadeIn key={action.label} index={3 + index} className="flex">
          <button
            type="button"
            onClick={action.onClick}
            className="h-[48px] flex-1 rounded-[8px] bg-[#20272F] text-[15px] font-semibold text-white"
          >
            {action.label} →
          </button>
        </SlideOverFadeIn>
      ))}
    </div>
  );
}
