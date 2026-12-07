import type { ReactNode } from 'react';
import type { RefObject } from 'react';
import { IcSpinner } from '@mf-project/ui';
import Timer from '@/components/Timer';
import { formatPhone } from '@/lib/validators';

const TITLE_CLS = 'text-[#363636] text-[22px] font-medium leading-[27px]';
const INPUT_CLS =
  'block w-full h-14 bg-white border border-[#191919] rounded text-slate-800 text-base leading-none placeholder-[#AAAAAA] px-4 py-[14px] outline-none focus:border-[#191919] focus:ring-1 focus:ring-[#191919] transition-all';
const INPUT_ERR_CLS =
  'block w-full h-14 bg-white border border-red-400 rounded text-slate-800 text-base leading-none placeholder-[#AAAAAA] px-4 py-[14px] outline-none focus:ring-0 focus:ring-offset-0 focus:border-red-400 transition-all';

/** 하단 고정 버튼 — 정보수정 서브페이지들과 같은 박스모델(safe-area 바깥 패딩) */
function SubmitBar({
  label,
  disabled,
  keyboardOpen,
  onSubmit,
}: {
  label: string;
  disabled: boolean;
  /** 키보드가 홈 인디케이터를 덮고 있으면 safe-area까지 더하면 버튼이 과하게 뜬다 */
  keyboardOpen: boolean;
  onSubmit: () => void;
}) {
  return (
    <div
      className={`shrink-0 border-t border-black/[0.08] ${
        keyboardOpen ? '' : 'pb-safe-bottom'
      }`}
    >
      <div className="px-[16px] py-[12px]">
        <button
          type="button"
          onClick={onSubmit}
          disabled={disabled}
          className="w-full h-[48px] rounded-[4px] bg-[#32008C] text-[15px] leading-[18px] font-semibold text-white disabled:opacity-40"
        >
          {label}
        </button>
      </div>
    </div>
  );
}

interface PhoneInputSceneProps {
  title: ReactNode;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  inputRef: RefObject<HTMLInputElement | null>;
  submitLabel: string;
  submitDisabled: boolean;
  keyboardOpen: boolean;
  onSubmit: () => void;
}

export function PhoneInputScene({
  title,
  value,
  onChange,
  error,
  inputRef,
  submitLabel,
  submitDisabled,
  keyboardOpen,
  onSubmit,
}: PhoneInputSceneProps) {
  return (
    <>
      <div className="flex-1 overflow-y-auto px-[26px] pt-[32px]">
        <p className={TITLE_CLS}>{title}</p>
        <div className="mt-[23px]">
          <input
            ref={inputRef}
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            className={error ? INPUT_ERR_CLS : INPUT_CLS}
            placeholder="휴대폰 번호"
            value={value}
            maxLength={11}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (['e', 'E', '+', '.'].includes(e.key)) e.preventDefault();
              if (e.key === 'Enter' && !submitDisabled) onSubmit();
            }}
          />
          {error && (
            <p className="mt-[8px] text-red-500 text-sm font-semibold">
              ⓘ {error}
            </p>
          )}
        </div>
      </div>
      <SubmitBar
        label={submitLabel}
        disabled={submitDisabled}
        keyboardOpen={keyboardOpen}
        onSubmit={onSubmit}
      />
    </>
  );
}

interface CodeInputSceneProps {
  mobilePhone: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  inputRef: RefObject<HTMLInputElement | null>;
  timerStart: number;
  onResend: () => void;
  submitDisabled: boolean;
  keyboardOpen: boolean;
  onSubmit: () => void;
}

export function CodeInputScene({
  mobilePhone,
  value,
  onChange,
  error,
  inputRef,
  timerStart,
  onResend,
  submitDisabled,
  keyboardOpen,
  onSubmit,
}: CodeInputSceneProps) {
  return (
    <>
      <div className="flex-1 overflow-y-auto px-[26px] pt-[32px]">
        <p className={TITLE_CLS}>
          <span className="text-[#6433DF]">{formatPhone(mobilePhone)}</span>로
          <br />
          인증번호를 발송 드렸어요.
        </p>
        <div className="mt-[23px] flex flex-col">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              className={error ? INPUT_ERR_CLS : INPUT_CLS}
              placeholder="데모 인증번호 0000을 입력하세요"
              value={value}
              maxLength={4}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (
                  ['ArrowUp', 'ArrowDown', 'e', 'E', '+', '-', '.'].includes(
                    e.key,
                  )
                ) {
                  e.preventDefault();
                }
                if (e.key === 'Enter' && !submitDisabled) onSubmit();
              }}
            />
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-[#6433DF] text-[15px] font-normal">
              <Timer seconds={180} start={timerStart} onEnd={onResend} />
            </span>
          </div>
          <div className="mt-[8px] flex items-start justify-between gap-2">
            <button
              type="button"
              className="text-left text-[#6433DF] text-sm font-semibold"
              onClick={onResend}
            >
              인증번호 재전송
            </button>
            {error && (
              <p className="shrink-0 text-red-500 text-sm font-semibold text-right">
                ⓘ {error}
              </p>
            )}
          </div>
        </div>
      </div>
      <SubmitBar
        label="확인"
        disabled={submitDisabled}
        keyboardOpen={keyboardOpen}
        onSubmit={onSubmit}
      />
    </>
  );
}

/** 처리 중 / 완료 — 로그인 LoadingScene과 같은 중앙 정렬 구조 */
export function StatusScene({
  message,
  showSpinner,
}: {
  message: string;
  showSpinner: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-5">
      {showSpinner && <IcSpinner width={36} height={36} stroke="#32008C" />}
      <p className="text-slate-500 text-sm font-medium tracking-wide">
        {message}
      </p>
    </div>
  );
}
