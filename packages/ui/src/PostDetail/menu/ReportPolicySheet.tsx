interface ReportPolicySheetProps {
  onBack: () => void;
}

interface PolicySubSection {
  heading: string;
  items: string[];
}

interface PolicySection {
  title: string;
  subSections: PolicySubSection[];
}

const SECTIONS: PolicySection[] = [
  {
    title: '1. 신고 정책',
    subSections: [
      {
        heading: '신고 범위',
        items: [
          '신고는 앱 내 등록된 모든 콘텐츠(기록, 리뷰, 자유글)가 해당합니다.',
        ],
      },
      {
        heading: '신고자 처리',
        items: [
          '아래 정리된 신고 대상 항목에 따라 관리자가 신고건을 검수하고, 합당한 신고라고 판단되는 경우에 해당합니다.',
          '회원님들의 신고는 익명으로 처리되며, 신고한 즉시 해당 게시물은 신고자의 목록에서 숨김처리 됩니다.',
        ],
      },
      {
        heading: '허위 신고 대응',
        items: [
          '정상적 게시물에 대해 허위/악의적 신고를 반복해서 접수하는 경우, 서비스 이용 제한 정책에 따라 신고 접수자에게 상응하는 페널티를 부여합니다.',
        ],
      },
    ],
  },
  {
    title: '2. 신고 대상',
    subSections: [
      {
        heading: '신뢰할 수 없는 정보',
        items: [
          '부정확한 정보를 포함하여 올바른 정보를 획득하기 어려운 게시글',
          '거짓된 기록 등 비양심적 행위가 의심되거나 조장하는 게시글',
          '상품배, 장비 등 기록과 무관한 홍보, 광고성 게시글',
          '상품 카페, 손맛터, 가두리 양식장 등 인위적인 장소의 게시물로 의심되는 게시글',
        ],
      },
      {
        heading: '존중없는 표현',
        items: [
          '특정인을 비난하거나 따돌리는 게시글',
          '비속어, 욕설 등 타인을 존중하지 않는 표현이 담긴 게시글',
        ],
      },
      {
        heading: '윤리/준법 위반',
        items: [
          '금지체장, 금어기 등을 고의적으로 위반하거나 조장하는 게시글',
          '환경을 해하거나 그런 행위를 조장하는 게시글',
          '상품금지구역을 위반하거나 조장하는 게시글',
          '물고기 학대 등 생명경시 행동이 포함되거나 조장하는 게시글',
          '타인의 지적재산권을 침해하거나 조장하는 게시글',
        ],
      },
    ],
  },
];

/** 신고 정책 상세 — 풀스크린 오버레이, AccuseReasonSheet 위로 한 겹 더 슬라이드 인 */
const ReportPolicySheet = ({ onBack }: ReportPolicySheetProps) => {
  return (
    <div className="flex h-full flex-col bg-white">
      {/* 상태바 세이프에어리어 스페이서 */}
      <div className="shrink-0 pt-safe-top" />

      {/* 헤더(Navigation/Sub-top) — AccuseReasonSheet와 동일 구조, 타이틀 텍스트 없음(Label display:none) */}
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

      <div
        className="flex-1 overflow-y-auto px-[20px] pt-[16px]"
        style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
      >
        <p className="text-[14px] leading-[20px] text-gray-800">
          MF Project은 상품의 기록을 통해 정보와 교류를 이어가는 상품
          커뮤니티입니다.
        </p>
        <p className="mt-[12px] text-[14px] leading-[20px] text-gray-800">
          모두가 즐거운 공간이 되기 위해 아래와 같이 신고 정책을 수립했고, 해당
          정책에 의해 게시물을 관리하고자 합니다. 아래 해당하는 게시물을
          발견하면 적극적으로 신고해 주세요.
        </p>
        <p className="mt-[8px] text-[13px] leading-[18px] text-gray-600">
          *신고는 익명으로 처리되며 제보자의 정보는 안전하게 보호됩니다.
        </p>

        {SECTIONS.map((section) => (
          <div key={section.title} className="mt-[28px]">
            <p className="text-[16px] font-bold text-gray-800">
              {section.title}
            </p>
            <div className="mt-[12px] flex flex-col gap-y-[16px]">
              {section.subSections.map((sub) => (
                <div key={sub.heading}>
                  <p className="text-[14px] font-semibold text-[#6433DF]">
                    {sub.heading}
                  </p>
                  <ul className="mt-[6px] flex flex-col gap-y-[4px]">
                    {sub.items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-x-[6px] text-[13px] leading-[19px] text-gray-600"
                      >
                        <span className="shrink-0">-</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ))}

        <p className="mt-[28px] text-[14px] leading-[20px] text-gray-800">
          &apos;상품&apos;라는 주제로 하나 된 공간인 만큼 온정과 배려가 넘치는
          커뮤니티로 함께 만들어가요!
        </p>
      </div>
    </div>
  );
};

export default ReportPolicySheet;
