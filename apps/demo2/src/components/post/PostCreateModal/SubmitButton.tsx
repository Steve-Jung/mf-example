interface SubmitButtonProps {
  isValid: boolean;
  disabled?: boolean;
  onValidSubmit: () => void;
  onInvalidSubmit: () => void;
  /** 기본값: "게시물 등록하기" — 수정 모드에서는 "게시물 수정하기"로 전달 */
  label?: string;
}

/**
 * 게시물 등록하기 — 하단 고정 버튼.
 * 부모(PostInputForm)가 flex-column 구조에서 스크롤 영역 밖(shrink-0)에 배치해
 * "스크롤 시 하단에 고정되어 따라오는" 효과를 만든다. 좌우 16px 반응형 여백.
 *
 * 항상 클릭 가능 — 미충족 상태에서 클릭하면 onInvalidSubmit(toast+포커스 이동)을 호출한다.
 * disabled(제출 진행 중)일 때만 실제로 클릭을 막는다.
 */
export default function SubmitButton({
  isValid,
  disabled,
  onValidSubmit,
  onInvalidSubmit,
  label = '게시물 등록하기',
}: SubmitButtonProps) {
  return (
    <div
      className="shrink-0 px-[16px] pt-[12px] bg-white"
      style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => (isValid ? onValidSubmit() : onInvalidSubmit())}
        aria-disabled={!isValid}
        className="w-full h-[48px] rounded-[4px] bg-[#32008C] text-[15px] font-semibold text-white transition-opacity duration-150 disabled:opacity-60 outline-none focus:outline-none focus-visible:outline-none"
        style={{ opacity: isValid ? 1 : 0.4 }}
      >
        {label}
      </button>
    </div>
  );
}
