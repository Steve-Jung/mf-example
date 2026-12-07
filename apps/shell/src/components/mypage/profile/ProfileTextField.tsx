import { MyPageTextInput } from '../MyPageTextInput';

interface ProfileTextFieldProps {
  label: string;
  counter?: { current: number; max: number };
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  type?: 'text' | 'email';
}

export function ProfileTextField({
  label,
  counter,
  value,
  onChange,
  placeholder,
  maxLength,
  error,
  type = 'text',
}: ProfileTextFieldProps) {
  return (
    <div className="flex flex-col gap-[8px]">
      <div className="px-[20px] flex items-center justify-between">
        <span className="text-[14px] leading-[17px] font-semibold text-[#AAAAAA]">
          {label}
        </span>
        {counter && (
          <span className="text-[14px] leading-[17px] font-semibold text-[#AAAAAA]">
            <span className="text-[#363636]">{counter.current}</span>/
            {counter.max}
          </span>
        )}
      </div>

      <div className="px-[20px] flex flex-col gap-[6px]">
        <MyPageTextInput
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          error={error}
        />
      </div>
    </div>
  );
}
