import { IcArrowLeft } from '@mf-project/ui';
import { PolicyContent } from '../mypage/terms/PolicyContent';
import type { PolicyItem } from './useLoginAuth';

interface PolicyDetailSceneProps {
  policy: PolicyItem;
  onBack: () => void;
  onAgree: () => void;
}

export default function PolicyDetailScene({
  policy,
  onBack,
  onAgree,
}: PolicyDetailSceneProps) {
  return (
    <div className="absolute inset-0 flex flex-col bg-white">
      <div className="shrink-0 pt-safe-top">
        <div className="flex items-center gap-2 px-5 py-[10.5px]">
          <button
            type="button"
            className="-m-1 p-1"
            onClick={onBack}
            aria-label="뒤로가기"
          >
            <IcArrowLeft />
          </button>
          <span className="text-[18px] font-semibold leading-[21px] tracking-[-0.54px] text-black">
            {policy.title}
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-6">
        <PolicyContent html={policy.content} />
      </div>

      <div
        className="shrink-0 border-t border-black/[0.08] px-4 pt-3"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          className="h-12 w-full rounded-[4px] bg-[#32008C] text-[15px] font-semibold leading-[18px] tracking-[-0.3px] text-white"
          onClick={onAgree}
        >
          동의하고 돌아가기
        </button>
      </div>
    </div>
  );
}
