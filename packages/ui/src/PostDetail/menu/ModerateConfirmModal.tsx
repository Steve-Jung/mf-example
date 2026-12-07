import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import IcX from '../../icons/IcX';
import { SHEET_EASE } from '../sheetMotion';
import { SHEET_OPEN_MS } from '../sheetMotion';
import { SHEET_CLOSE_MS } from '../sheetMotion';
import { scheduleSheetEnter } from '../sheetMotion';
import { FrameOverlay } from '../FrameOverlay';

export interface ModeratePreview {
  species?: string;
  createdAt?: string | Date;
  address?: string;
  nickName?: string;
}

export type ModerateVariant = 'accuse' | 'hide' | 'block' | 'delete';

interface ModerateConfirmModalProps {
  isOpen: boolean;
  variant: ModerateVariant;
  /** 신고 사유(선택 사유 설명문 또는 직접입력 텍스트) — accuse 전용 */
  note?: string;
  /** 숨김/차단 확인에 넣는 간략 게시물 정보(이미지 제외) — 카테고리·일시·위치·닉네임 */
  preview?: ModeratePreview;
  onCancel: () => void;
  onConfirm: () => void;
  /** 댓글처럼 더 위에 떠야 하는 소비처가 올려 쓴다 — 미지정 시 게시물 메뉴(200) 위 */
  zIndex?: number;
  /** variant 기본 문구를 덮어쓴다(댓글 대상일 때 "게시물"→"댓글") */
  title?: string;
  /** variant 기본 설명문을 덮어쓴다(차단 해제처럼 반대 동작일 때) */
  description?: string;
  /** 확인 버튼 라벨 — 미지정 시 variant 기본값 */
  confirmLabel?: string;
  /** hide 안내문이 가리키는 대상 — 댓글 대상이면 '댓글' */
  subject?: string;
}

const TITLES: Record<ModerateVariant, string> = {
  accuse: '정말 신고하시겠습니까?',
  hide: '정말로 숨기시겠습니까?',
  block: '이 사용자를 차단할까요?',
  delete: '이 게시물을 삭제할까요?',
};

const PREVIEW_LABELS: { key: keyof ModeratePreview; label: string }[] = [
  { key: 'species', label: '카테고리' },
  { key: 'createdAt', label: '등록일' },
  { key: 'address', label: '위치' },
  { key: 'nickName', label: '작성자' },
];

/**
 * 신고/숨김/차단/삭제 실행 직전 중앙 확인 모달(4종 공통) — Figma "CenterModal" 스펙(293px 폭,
 * Head/Contents/Button 3단) 기준. PostMenu(바텀시트, z-index 200/201) 위에 겹쳐 화면
 * 정중앙에 뜨도록 z-index를 더 높게 잡는다. hide/block의 미리보기 박스는 콘텐츠 높이가
 * 가변이라 스펙의 고정 82px 대신 자체 여백을 유지하고, 타이포(폰트 크기·색상)만 스펙을 따른다.
 * 딤 페이드 + 다이얼로그 아래→위 슬라이드업으로 열리고 역방향으로 닫힌다.
 */
const ModerateConfirmModal = ({
  isOpen,
  variant,
  note,
  preview,
  onCancel,
  onConfirm,
  zIndex = 300,
  title,
  description,
  confirmLabel,
  subject = '글',
}: ModerateConfirmModalProps) => {
  // 닫힘 트랜지션이 끝난 뒤 DOM 제거 — 다른 바텀시트들과 동일한 패턴.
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

  const previewRows = preview
    ? PREVIEW_LABELS.map(({ key, label }) => {
        const raw = preview[key];
        if (!raw) return null;
        const value =
          key === 'createdAt'
            ? format(raw as string | Date, 'yyyy.MM.dd')
            : raw;
        return { label, value: value as string };
      }).filter((row): row is { label: string; value: string } => row !== null)
    : [];

  return (
    <FrameOverlay zIndex={zIndex}>
      <div
        aria-hidden="true"
        onClick={onCancel}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 300,
          opacity: visible ? 1 : 0,
          transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 301,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 24px',
        }}
      >
        <div
          className="w-full max-w-[340px] overflow-hidden rounded-[8px] bg-white"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(24px)',
            transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}, transform ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
          }}
        >
          {/* Modal/Center/Head — 타이틀은 시안상 노출 없이 X만 우측 정렬(Modal/Bottom/Head와 동일 패턴) */}
          <div className="flex items-center justify-end px-[20px] pb-[12px] pt-[24px]">
            <button
              type="button"
              onClick={onCancel}
              aria-label="닫기"
              className="flex h-[22px] w-[18px] items-center justify-center outline-none focus:outline-none focus-visible:outline-none"
            >
              <IcX width={18} height={18} fill="#1A1A1A" />
            </button>
          </div>

          {/* Modal/Center/Contents */}
          <div className="px-[24px] py-[12px]">
            <div className="flex flex-col gap-y-[16px]">
              <p className="text-[21px] font-semibold leading-[25px] tracking-[-0.03em] text-[#363636]">
                {title ?? TITLES[variant]}
              </p>

              {description && (
                <p className="text-[14px] font-normal leading-[17px] tracking-[-0.02em] text-[#363636]">
                  {description}
                </p>
              )}

              {!description && variant === 'hide' && (
                <div className="flex flex-col gap-y-[8px]">
                  <p className="text-[14px] font-normal leading-[17px] tracking-[-0.02em] text-[#363636]">
                    숨기기 즉시 이 {subject}은 회원님께 노출되지 않습니다.
                    <br />
                    다시 복구를 희망하는 경우 고객센터로 접수해 주시면 처리해
                    드릴게요!
                  </p>
                  <p className="text-[12.5px] font-normal leading-[16px] tracking-[-0.02em] text-[#767676]">
                    *처리에 시간이 소요될 수 있습니다.
                  </p>
                </div>
              )}

              {!description && variant === 'block' && (
                <p className="text-[14px] font-normal leading-[17px] tracking-[-0.02em] text-[#363636]">
                  차단하면 이 사용자의 모든 게시물이 보이지 않아요.
                </p>
              )}

              {!description && variant === 'delete' && (
                <p className="text-[14px] font-normal leading-[17px] tracking-[-0.02em] text-[#363636]">
                  삭제한 게시물은 복구할 수 없어요.
                </p>
              )}

              {!description && variant === 'accuse' && note && (
                <p className="text-[14px] font-normal leading-[17px] tracking-[-0.02em] text-[#363636]">
                  {note}
                </p>
              )}
            </div>

            {previewRows.length > 0 &&
              (variant === 'hide' || variant === 'block') && (
                <div className="mt-[12px] flex flex-col gap-y-[6px] rounded-[8px] bg-[#F7F7F8] p-[13px]">
                  {previewRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex gap-x-[8px] text-[12.5px]"
                    >
                      <span className="w-[36px] shrink-0 text-[#767676]">
                        {row.label}
                      </span>
                      <span className="text-[#363636]">{row.value}</span>
                    </div>
                  ))}
                </div>
              )}
          </div>

          {/* Modal/Center/Button */}
          <div className="flex flex-col items-center px-[20px] pb-[24px] pt-[20px]">
            <div className="flex w-full gap-x-[8px]">
              <button
                type="button"
                onClick={onCancel}
                className="flex h-[48px] flex-1 items-center justify-center gap-x-[6px] rounded-[4px] bg-[#F3F3F3] text-[15px] font-semibold leading-[18px] tracking-[-0.02em] text-[#363636]"
              >
                취소
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`flex h-[48px] flex-1 items-center justify-center gap-x-[6px] rounded-[4px] text-[15px] font-semibold leading-[18px] tracking-[-0.02em] text-white ${
                  variant === 'delete' ? 'bg-[#F0262A]' : 'bg-[#32008C]'
                }`}
              >
                {confirmLabel ?? (variant === 'delete' ? '삭제' : '확인')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </FrameOverlay>
  );
};

export default ModerateConfirmModal;
