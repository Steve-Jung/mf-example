import { useEffect, useState } from 'react';
import { SHEET_EASE } from '@/constants/sheetMotion';
import { SHEET_OPEN_MS } from '@/constants/sheetMotion';
import { SHEET_CLOSE_MS } from '@/constants/sheetMotion';
import { scheduleSheetEnter } from '@/constants/sheetMotion';
import { PostFrameOverlay as FrameOverlay } from '@mf-project/ui';
import CloseIcon from './CloseIcon';
import CheckIcon from './CheckIcon';

interface SelectBottomModalGroup {
  /** 구분선으로 나뉘는 그룹 — 상품기법은 그룹 1개, 미끼는 루어/생미끼/떡밥 3그룹 */
  items: string[];
}

interface SelectBottomModalProps {
  isOpen: boolean;
  title: string;
  groups: SelectBottomModalGroup[];
  /** 현재 미리보기 선택값(선택완료 전) */
  selected: string | null;
  onSelect: (key: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * 상품기법·미끼 공용 단일선택 바텀모달.
 * 헤더(타이틀+닫기)와 하단 선택완료 버튼은 고정, 항목 리스트만 스크롤.
 */
export default function SelectBottomModal({
  isOpen,
  title,
  groups,
  selected,
  onSelect,
  onClose,
  onConfirm,
}: SelectBottomModalProps) {
  // 마운트/언마운트 지연 — 닫힘 트랜지션(translateY)이 끝난 뒤 DOM 제거
  const [mounted, setMounted] = useState(isOpen);
  // 마운트 직후 닫힌 위치에서 시작해야 다음 프레임 전환이 transition 대상이 된다.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      return scheduleSheetEnter(() => setVisible(true));
    }
    setVisible(false);
    const timer = setTimeout(() => setMounted(false), SHEET_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!mounted) return null;
  if (typeof document === 'undefined') return null;

  // Sheet.Container에 transform:translateY가 걸려 있어(react-modal-sheet), 그 안에 position:fixed를
  // 두면 뷰포트가 아니라 그 transform 컨테이너 기준으로 갇힌다 — z-index를 아무리 올려도 Sheet 밖의
  // 진짜 fixed 요소(등록 버튼 등)를 못 이긴다. FrameOverlay로 document.body에 포탈해 진짜
  // 최상위 fixed 컬럼(1024px 중앙) 기준으로 배치한다.
  return (
    <FrameOverlay zIndex={200}>
      {/* backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          zIndex: 200,
          opacity: visible ? 1 : 0,
          transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      />
      {/* sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: '70vh',
          background: '#fff',
          borderRadius: '12px 12px 0 0',
          zIndex: 201,
          display: 'flex',
          flexDirection: 'column',
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transition: `transform ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      >
        {/* 헤더 — 고정 */}
        <div className="flex items-center justify-between px-[20px] h-[58px] shrink-0">
          <strong className="text-[16px] font-bold text-[#363636]">
            {title}
          </strong>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex items-center justify-center outline-none focus:outline-none focus-visible:outline-none"
          >
            <CloseIcon />
          </button>
        </div>

        {/* 리스트 — 스크롤 */}
        <div className="flex-1 overflow-y-auto px-[20px] pb-[8px]">
          {groups.map((group, groupIdx) => (
            <div key={groupIdx}>
              {groupIdx > 0 && <hr className="my-[4px] border-[#F0F0F0]" />}
              {group.items.map((item) => {
                const isSelected = item === selected;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onSelect(item)}
                    aria-pressed={isSelected}
                    className="flex items-center justify-between w-full h-[48px] text-left outline-none focus:outline-none focus:ring-0"
                  >
                    <span
                      className={[
                        'text-[15px]',
                        isSelected
                          ? 'font-bold text-[#363636]'
                          : 'font-medium text-[#767676]',
                      ].join(' ')}
                    >
                      {item}
                    </span>
                    {isSelected && <CheckIcon size={20} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* 선택완료 버튼 — 고정. Tailwind 임의값 calc()는 +/- 앞뒤에 공백이 없으면(예:
         * `calc(12px+env(...))`) 유효하지 않은 CSS라 safe-area 보정이 통째로 무시돼 버튼이
         * 화면 맨 아래에 그대로 붙어버린다(웹뷰 하단 제스처 영역에 가려 탭 불가) — 인라인
         * style로 공백을 확실히 넣는다. */}
        <div
          className="shrink-0 px-[16px] pt-[12px]"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={onConfirm}
            disabled={!selected}
            className="w-full h-[48px] rounded-[4px] bg-[#32008C] text-[15px] font-semibold text-white disabled:opacity-40 outline-none focus:outline-none focus-visible:outline-none"
          >
            선택완료
          </button>
        </div>
      </div>
    </FrameOverlay>
  );
}
