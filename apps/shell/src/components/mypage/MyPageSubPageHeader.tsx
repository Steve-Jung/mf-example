import type { ReactNode } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { IcArrowLeft } from '@mf-project/ui';

interface MyPageSubPageHeaderProps {
  title?: string;
  right?: ReactNode;
  /** 되돌릴 수 없는 처리 중에는 이탈을 막아야 한다 */
  backDisabled?: boolean;
  /** 화면 배경이 다르면 safe-area까지 같은 색이어야 경계가 안 보인다 */
  bgClass?: string;
  /** 딥링크로 바로 들어올 수 있는 화면은 navigate(-1)이 사이트 밖으로 나간다 */
  onBack?: () => void;
}

export function MyPageSubPageHeader({
  title,
  right,
  backDisabled = false,
  bgClass = 'bg-[#FFFFFF]',
  onBack,
}: MyPageSubPageHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className={`shrink-0 pt-safe-top ${bgClass}`}>
      <div className="h-[45px] px-[20px] flex items-center justify-between">
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            onClick={onBack ?? (() => navigate(-1))}
            disabled={backDisabled}
            aria-label="뒤로가기"
            className="-m-1 p-1 flex items-center justify-center disabled:opacity-40"
          >
            <IcArrowLeft width={18} height={16} fill="#1A1A1A" />
          </button>
          {title && (
            <p className="text-[18px] leading-[21px] font-semibold text-black">
              {title}
            </p>
          )}
        </div>
        {right}
      </div>
    </div>
  );
}
