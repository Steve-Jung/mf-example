import { IcClearCircle } from '@mf-project/ui';
import { IcInfoCircle } from '@mf-project/ui';

interface MyPageTextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  type?: 'text' | 'email';
}

/** 마이페이지 하위 페이지의 단일 행 입력. 라벨/카운터는 소비처가 소유한다 — 화면마다 스펙이 다르다. */
export function MyPageTextInput({
  value,
  onChange,
  placeholder,
  maxLength,
  error,
  type = 'text',
}: MyPageTextInputProps) {
  return (
    <div className="flex flex-col gap-[4px] min-w-0">
      <div className="h-[46px] flex items-center gap-[8px] rounded-[4px] border border-[#8589A0]/[0.24] px-[16px] py-[14px]">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className="flex-1 min-w-0 border-0 p-0 bg-transparent text-[15px] leading-[18px] font-medium text-[#363636] outline-none shadow-none ring-0 ring-offset-0 focus:outline-none focus:shadow-none focus:ring-0 focus:ring-offset-0 placeholder:text-[#AAAAAA]"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="지우기"
            className="shrink-0 flex items-center justify-center"
          >
            <IcClearCircle width={16} height={16} />
          </button>
        )}
      </div>

      {error && (
        <div className="pl-[4px] pb-[5px] flex items-center gap-[4px]">
          <IcInfoCircle width={14} height={14} fill="#EE0005" />
          <span className="text-[13px] leading-[16px] font-normal text-[#EE0005]">
            {error}
          </span>
        </div>
      )}
    </div>
  );
}
