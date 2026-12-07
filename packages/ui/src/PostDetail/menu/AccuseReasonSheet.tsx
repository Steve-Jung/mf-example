import IcChevron from '../../icons/IcChevronLeft';
import { ACCUSE_REASONS, AccuseReason } from './accuseReasons';

interface AccuseReasonSheetProps {
  onBack: () => void;
  onOpenPolicy: () => void;
  onSelectReason: (reason: AccuseReason) => void;
  /** 신고 대상을 가리키는 안내 문구 — 댓글 대상이면 소비처가 바꿔 넘긴다 */
  title?: string;
  /** 대상별 사유 목록 — 미지정 시 게시물 사유 전체 */
  reasons?: AccuseReason[];
}

/**
 * 신고 사유 선택 화면 — 풀스크린 오버레이(PostMenu 바텀시트와 별개, 부모가 fixed inset:0로
 * 우→좌 슬라이드시킨다). 행 클릭 시 바로 부모에 사유를 전달해 중앙 확인 모달을 띄운다
 * (하단 확정 버튼 없음, 선택 상태도 유지하지 않는다).
 */
const AccuseReasonSheet = ({
  onBack,
  onOpenPolicy,
  onSelectReason,
  title = '이 게시물에 문제가 있나요?',
  reasons = ACCUSE_REASONS,
}: AccuseReasonSheetProps) => {
  return (
    <div className="flex h-full flex-col bg-white">
      {/* 상태바 세이프에어리어 스페이서 */}
      <div className="shrink-0 pt-safe-top" />

      {/* 헤더(Navigation/Sub-top) — 시안에 타이틀 텍스트 없음, 뒤로가기 화살표만 */}
      <div
        className="flex shrink-0 items-center gap-x-[8px] px-[20px]"
        style={{
          minHeight: '45px',
          paddingTop: '10.5px',
          paddingBottom: '10.5px',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로"
          className="flex items-center justify-center w-[18px] h-[16px]"
        >
          <svg
            width="18"
            height="16"
            viewBox="0 0 18 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7.22169 0.86438C7.61222 0.473926 8.24525 0.473879 8.63575 0.86438C9.02619 1.25489 9.02619 1.88794 8.63575 2.27844L3.91407 7.00012H16.5C17.0523 7.00012 17.5 7.44784 17.5 8.00012C17.4999 8.55234 17.0522 9.00012 16.5 9.00012H3.91407L8.63575 13.7218C9.02607 14.1123 9.02621 14.7454 8.63575 15.1359C8.24529 15.5262 7.61221 15.5262 7.22169 15.1359L0.79298 8.70715C0.402479 8.31665 0.402526 7.68362 0.79298 7.29309L7.22169 0.86438Z"
              fill="#1A1A1A"
            />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* 안내 — 헤더와 16px 간격 */}
        <div className="px-[20px] pt-[16px] pb-[50px]">
          <p className="text-[19px] font-bold leading-[23px] tracking-[-0.03em] text-gray-800">
            {title}
          </p>
          <div className="mt-[16px] flex flex-col gap-y-[6px] text-[14px] leading-[17px] tracking-[-0.02em] text-gray-600">
            <p>신고는 익명으로 처리되며 제보자의 정보는 안전하게 보호됩니다.</p>
            <p>
              허위/악의적 신고 반복 시 신고자에게 앱 사용 정지 등 상응하는
              페널티가 적용됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPolicy}
            className="mt-[16px] flex items-center gap-x-[4px]"
          >
            <span className="text-[14px] font-medium leading-[17px] tracking-[-0.02em] text-[#6433DF]">
              신고 정책 더보기
            </span>
            <span style={{ transform: 'rotate(180deg)' }}>
              <IcChevron fill="#6433DF" width={7} height={12} />
            </span>
          </button>
        </div>

        {/* 사유 목록 — 클릭 시 바로 중앙 확인 모달 */}
        <div className="px-[20px]">
          {reasons.map((reason) => (
            <button
              key={reason.id}
              type="button"
              onClick={() => onSelectReason(reason)}
              className="flex w-full items-center justify-between gap-x-[8px] border-b border-gray-200 py-[24px] pr-[8px] text-left last:border-b-0"
            >
              <span className="text-[16px] font-medium leading-[19px] tracking-[-0.02em] text-[#555555]">
                {reason.label}
              </span>
              <span
                style={{ transform: 'rotate(180deg)' }}
                className="shrink-0"
              >
                <IcChevron fill="#767676" width={8} height={14} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AccuseReasonSheet;
