import type { ReactNode } from 'react';
import { IcSpinner } from '@mf-project/ui';

export type AccountLinkButtonVariant = 'outline' | 'link' | 'unlink';

interface AccountLinkRowProps {
  icon: ReactNode;
  thumbBg: string;
  title: ReactNode;
  subtitle: string;
  /** 미연동 상태의 안내 문구는 값보다 흐리다 */
  subtitleMuted?: boolean;
  buttonLabel: string;
  buttonVariant: AccountLinkButtonVariant;
  pending?: boolean;
  onPress: () => void;
}

const BUTTON_BASE =
  'shrink-0 w-[72px] h-[42px] rounded-[4px] flex items-center justify-center text-[14px] leading-[17px] font-semibold transition-colors duration-200 disabled:opacity-60';

const BUTTON_VARIANT: Record<AccountLinkButtonVariant, string> = {
  outline: 'border border-[#8589A0]/[0.36] text-[#767676]',
  link: 'bg-[#32008C] text-white',
  unlink: 'bg-[#F8E4E4] text-[#EE0005]',
};

const SPINNER_COLOR: Record<AccountLinkButtonVariant, string> = {
  outline: '#767676',
  link: '#FFFFFF',
  unlink: '#EE0005',
};

export function AccountLinkRow({
  icon,
  thumbBg,
  title,
  subtitle,
  subtitleMuted = false,
  buttonLabel,
  buttonVariant,
  pending = false,
  onPress,
}: AccountLinkRowProps) {
  return (
    <div className="flex items-center justify-between gap-[21px] px-[24px]">
      <div className="flex items-center gap-[16px] min-w-0">
        <span
          className="shrink-0 w-[46px] h-[46px] rounded-full flex items-center justify-center"
          style={{ backgroundColor: thumbBg }}
        >
          {icon}
        </span>
        <span className="flex flex-col gap-[6px] min-w-0">
          <span className="text-[15px] leading-[18px] font-semibold text-[#363636]">
            {title}
          </span>
          <span
            className={`text-[15px] leading-[18px] font-normal truncate transition-colors duration-200 ${
              subtitleMuted ? 'text-[#AAAAAA]' : 'text-[#767676]'
            }`}
          >
            {subtitle}
          </span>
        </span>
      </div>

      <button
        type="button"
        onClick={onPress}
        disabled={pending}
        className={`${BUTTON_BASE} ${BUTTON_VARIANT[buttonVariant]}`}
      >
        {pending ? (
          <IcSpinner
            width={18}
            height={18}
            stroke={SPINNER_COLOR[buttonVariant]}
          />
        ) : (
          buttonLabel
        )}
      </button>
    </div>
  );
}
