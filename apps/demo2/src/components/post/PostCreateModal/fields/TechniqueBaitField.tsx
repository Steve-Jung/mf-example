import { useState } from 'react';
import { useBlockDirectEntry } from '@mf-project/ui';
import { useQueryModal } from '@mf-project/ui';
import {
  CATCH_METHODS,
  BAIT_CATEGORIES,
  findBaitCategory,
} from '@/types/post';
import type { BaitCategoryKey } from '@/types/post';
import SelectBottomModal from '../SelectBottomModal';

interface TechniqueBaitFieldProps {
  catchMethod: string | null;
  baitDetail: string | null;
  onCatchMethodChange: (v: string) => void;
  onBaitChange: (category: BaitCategoryKey, detail: string) => void;
  fieldRef?: React.Ref<HTMLDivElement>;
  disabled?: boolean;
}

type OpenModal = 'method' | 'bait' | null;

const METHOD_GROUPS = [{ items: CATCH_METHODS.map((m) => m.key) }];
const BAIT_GROUPS = BAIT_CATEGORIES.map((cat) => ({
  items: cat.child?.map((c) => c.key) ?? [],
}));

function SelectBox({
  label,
  value,
  onClick,
  disabled,
}: {
  label: string;
  value: string | null;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex-1 min-w-0 flex items-center justify-between h-[46px] px-[16px] bg-[#F8F8F8] rounded-[4px] outline-none focus:outline-none focus-visible:outline-none"
    >
      <span
        className={[
          'text-[15px] font-medium truncate',
          value ? 'text-[#363636]' : 'text-[#AAAAAA]',
        ].join(' ')}
      >
        {value ?? label}
      </span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M5 7.5L10 12.5L15 7.5"
          stroke="#1A1A1A"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** 상품기법·미끼 — 셀렉트박스 2개, 각각 바텀모달에서 단일 선택 후 선택완료로 확정. */
export default function TechniqueBaitField({
  catchMethod,
  baitDetail,
  onCatchMethodChange,
  onBaitChange,
  fieldRef,
  disabled,
}: TechniqueBaitFieldProps) {
  // 뒤로가기로 시트만 닫히려면 열림 상태가 URL에 있어야 한다 — 작성 중인 폼을 벗어나면 안 된다
  const selectModal = useQueryModal('clsel');
  useBlockDirectEntry(['clsel']);
  const openModal = selectModal.value as OpenModal;
  const [pendingMethod, setPendingMethod] = useState<string | null>(
    catchMethod,
  );
  const [pendingBait, setPendingBait] = useState<string | null>(baitDetail);

  const openMethodModal = () => {
    setPendingMethod(catchMethod);
    selectModal.open('method');
  };
  const openBaitModal = () => {
    setPendingBait(baitDetail);
    selectModal.open('bait');
  };
  const closeModal = () => selectModal.close();

  const confirmMethod = () => {
    if (pendingMethod) onCatchMethodChange(pendingMethod);
    closeModal();
  };
  const confirmBait = () => {
    if (pendingBait) {
      const category = findBaitCategory(pendingBait);
      if (category) onBaitChange(category, pendingBait);
    }
    closeModal();
  };

  return (
    <section aria-label="방식 및 옵션" ref={fieldRef}>
      <div className="flex items-center justify-between mb-[10px]">
        <strong className="text-[15px] font-bold text-[#363636]">
          방식 · 옵션
        </strong>
        <span className="text-[13px] font-medium text-[#835CE5]">필수항목</span>
      </div>
      <div className="flex gap-x-[8px]">
        <SelectBox
          label="방식"
          value={catchMethod}
          onClick={openMethodModal}
          disabled={disabled}
        />
        <SelectBox
          label="옵션"
          value={baitDetail}
          onClick={openBaitModal}
          disabled={disabled}
        />
      </div>

      <SelectBottomModal
        isOpen={openModal === 'method'}
        title="방식"
        groups={METHOD_GROUPS}
        selected={pendingMethod}
        onSelect={setPendingMethod}
        onClose={closeModal}
        onConfirm={confirmMethod}
      />
      <SelectBottomModal
        isOpen={openModal === 'bait'}
        title="옵션"
        groups={BAIT_GROUPS}
        selected={pendingBait}
        onSelect={setPendingBait}
        onClose={closeModal}
        onConfirm={confirmBait}
      />
    </section>
  );
}
