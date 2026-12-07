import { useCallback, useEffect, useRef, useState } from 'react';
import {
  normalizeDecimalInput,
  normalizeIntegerInput,
} from './normalizeNumericInput';

interface SizeCountFieldProps {
  sizeInCm: string;
  countInCategory: string;
  onSizeChange: (v: string) => void;
  onCountChange: (v: string) => void;
  fieldRef?: React.Ref<HTMLDivElement>;
  disabled?: boolean;
}

const INPUT_BASE_CLASS =
  'flex-1 min-w-0 h-[46px] px-[16px] border rounded-[4px] text-[15px] font-medium text-[#363636] placeholder:text-[#AAAAAA] outline-none focus:outline-none focus:ring-0 focus:shadow-none disabled:bg-[#F5F5F5]';
const INPUT_NORMAL_BORDER_CLASS =
  'border-[rgba(133,137,160,0.24)] focus:border-[rgba(133,137,160,0.24)]';
const INPUT_ERROR_BORDER_CLASS = 'border-[#F04438] focus:border-[#F04438]';

/** 경고 문구 노출 시간 — 걸러낸 값 자체는 이미 유효하므로 안내만 남기고 물러난다 */
const ERROR_VISIBLE_MS = 2000;

/** 잘못 누른 그 순간에만 알리고 스스로 걷히는 안내 메시지 */
function useTransientError() {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  useEffect(() => clearTimer, []);

  const show = useCallback((next: string | null) => {
    clearTimer();
    setMessage(next);
    if (!next) return;
    timerRef.current = setTimeout(() => setMessage(null), ERROR_VISIBLE_MS);
  }, []);

  return [message, show] as const;
}

export default function SizeCountField({
  sizeInCm,
  countInCategory,
  onSizeChange,
  onCountChange,
  fieldRef,
  disabled,
}: SizeCountFieldProps) {
  const [sizeError, setSizeError] = useTransientError();
  const [countError, setCountError] = useTransientError();

  // type='number'는 허용되지 않는 문자를 브라우저가 빈 문자열로 삼켜버려 경고를 띄울 수 없고,
  // 소수점을 찍는 중간 상태('35.')도 값이 사라진다 — 그래서 text로 받고 여기서 직접 거른다.
  // 붙여넣기·드래그앤드롭·자동완성도 모두 이 onChange를 지나므로 정규화 지점은 여기 하나면 된다.
  const handleSizeChange = (raw: string) => {
    const { value, error } = normalizeDecimalInput(raw);
    setSizeError(error);
    onSizeChange(value);
  };

  const handleCountChange = (raw: string) => {
    const { value, error } = normalizeIntegerInput(raw);
    setCountError(error);
    onCountChange(value);
  };

  return (
    <section aria-label="크기 및 수량" ref={fieldRef}>
      <div className="flex items-center justify-between mb-[10px]">
        <strong className="text-[15px] font-bold text-[#363636]">
          크기/수량
        </strong>
        <span className="text-[13px] font-medium text-[#835CE5]">필수항목</span>
      </div>
      <div className="flex gap-x-[8px]">
        <label className="flex-1 sr-only" htmlFor="catch-size">
          크기 (cm)
        </label>
        <input
          id="catch-size"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={sizeInCm}
          disabled={disabled}
          onChange={(e) => handleSizeChange(e.target.value)}
          onBlur={() => setSizeError(null)}
          placeholder="크기(cm)"
          aria-label="크기 (cm)"
          aria-invalid={!!sizeError}
          aria-describedby={sizeError ? 'catch-size-error' : undefined}
          className={`${INPUT_BASE_CLASS} ${sizeError ? INPUT_ERROR_BORDER_CLASS : INPUT_NORMAL_BORDER_CLASS}`}
        />
        <label className="flex-1 sr-only" htmlFor="catch-count">
          수량
        </label>
        <input
          id="catch-count"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={countInCategory}
          disabled={disabled}
          onChange={(e) => handleCountChange(e.target.value)}
          onBlur={() => setCountError(null)}
          placeholder="수량"
          aria-label="수량"
          aria-invalid={!!countError}
          aria-describedby={countError ? 'catch-count-error' : undefined}
          className={`${INPUT_BASE_CLASS} ${countError ? INPUT_ERROR_BORDER_CLASS : INPUT_NORMAL_BORDER_CLASS}`}
        />
      </div>
      {(sizeError || countError) && (
        <p
          className="mt-[8px] text-[13px] font-medium text-[#F04438]"
          role="alert"
        >
          {sizeError && <span id="catch-size-error">{sizeError}</span>}
          {sizeError && countError && <br />}
          {countError && <span id="catch-count-error">{countError}</span>}
        </p>
      )}
    </section>
  );
}
