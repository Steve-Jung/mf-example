import {
  FRESH_SEA_BAIT_LURE_COLOR,
  SEA_BAIT_LURE_COLOR,
} from './postConstants';
import { PostDetailData } from './types';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import RecordSectionHeader from './DetailSectionHeader';
import WeatherLog from './WeatherLog';
import commonBtLurecolorPng from '../assets/common/bt-lurecolor.png';
import { convertImageUrl } from '../ItemDetail/utils';

type RecordInfoProps = {
  post: PostDetailData;
  onOpenCategory?: (id: number) => void;
};

/** 게시물 정보 끝의 카테고리 도감 진입 — 시안(node 1762-64641) Item book */
function ItemBookCard({
  title,
  image,
  onClick,
}: {
  title: string;
  image?: string;
  onClick: () => void;
}) {
  return (
    <div className="px-[20px]">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center justify-between rounded-[4px] bg-[#F8F8F8] px-[20px] py-[12px]"
      >
        <span className="flex items-center gap-[18px]">
          <span className="flex h-[63px] w-[63px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3F3F3]">
            {image && (
              <img
                src={convertImageUrl(image, 300) ?? undefined}
                alt=""
                className="h-full w-full object-contain"
                loading="lazy"
                decoding="async"
              />
            )}
          </span>
          <span className="text-left text-[15px] font-semibold leading-[17.9px] tracking-[-0.3px] text-[#363636]">
            {title}의
            <br />더 많은 데이터 보기
          </span>
        </span>
        <svg
          width="8"
          height="14"
          viewBox="0 0 8 14"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M1 1L7 7L1 13"
            stroke="#AAAAAA"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}

/** 게시물 정보 펼침/접힘 토글 화살표 — 접힘(기본)=아래, 펼침=위 */
function MoreChevron({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="11"
      height="6"
      viewBox="0 0 11 6"
      fill="none"
      className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M1 1L5.5 5L10 1"
        stroke="#AAAAAA"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 게시물 정보 + 날씨 로그 통합 아코디언 — 시안(node 1284-47698) 기준 "게시물 정보" 타이틀+설명은
 * 접힘 여부와 무관하게 항상 보이고, 접히면 날씨 로그 타이틀까지 통째로 숨겨진다. 토글 버튼
 * 하나가 이 컴포넌트의 필드 전체 + WeatherLog(날씨 로그)를 함께 제어한다.
 */
const RecordInfo = ({ post, onOpenCategory }: RecordInfoProps) => {
  // 기본 접힘 — 시안(node 1284-47825)이 펼치기 전엔 "게시물 상세 더보기" 토글만 노출한다.
  const [expanded, setExpanded] = useState(false);

  // 접힘/펼침을 순간 전환이 아닌 부드러운 높이 애니메이션으로 처리하기 위해 실제 콘텐츠
  // 높이(scrollHeight)를 측정한다. contentRef 내부는 항상 전체 콘텐츠(필드+날씨로그)가
  // 렌더링돼 있고, 바깥 wrapper의 height만 40px↔실측 높이 사이로 트랜지션된다.
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(40);
  const species = post.category;

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    setContentHeight(expanded ? node.scrollHeight : 40);
  }, [expanded, post]);
  const makeCatchMethodDetailText = (detail: string, etc: string) => {
    if (detail.length > 0 && detail !== '기타') {
      if (detail.includes('카드준비물')) {
        return '외줄상품(카드준비물)';
      }
      if (detail.includes('던질')) {
        return '원투상품(던질)';
      }
      return `${detail}`;
    } else if (detail.length > 0 && detail === '기타') {
      if (etc) {
        return `${detail} · ${etc}`;
      } else {
        return detail;
      }
    }
    return '';
  };

  const makeCatchBaitText = useMemo(() => {
    if (!post) return '';

    const etcText =
      post.lureKindEtc ||
      post.liveBaitKindEtc ||
      post.pasteBaitEtc ||
      post.etcBait ||
      '';
    const kindText = post.lureKind
      ? post.lureKind
      : post.liveBaitKind
        ? post.liveBaitKind
        : post.pasteBait
          ? post.pasteBait
          : post.etcBait
            ? '기타'
            : '';
    return etcText ? `${kindText} · ${etcText}` : `${kindText}`;
  }, [post]);

  const makeCatchBaitTypeText = useMemo(() => {
    if (!post) return '';

    if (post.lureKind) {
      return post.lureTypeEtc ? post.lureTypeEtc : post.lureType;
    } else if (post.liveBaitKind) {
      return post.liveBaitTypeEtc
        ? post.liveBaitTypeEtc
        : post.liveBaitType;
    } else {
      return '';
    }
  }, [post]);

  const makeCatchBaitColor = useMemo(() => {
    return post.locationType === '바다'
      ? SEA_BAIT_LURE_COLOR.find((item) => item.key === post.lureColor)
      : FRESH_SEA_BAIT_LURE_COLOR.find(
          (item) => item.key === post.lureColor,
        );
  }, [post]);

  const fieldsContent = (
    <div className="flex flex-col gap-y-[10px] px-[20px]">
      {!!post.address && (
        <div className="flex">
          <div className="record-content-desc-title">위치</div>
          <div className="record-content-desc-info">{post.address}</div>
        </div>
      )}
      {!!makeCatchMethodDetailText(
        post.catchMethodType || '',
        post.catchMethodEtc || '',
      ) && (
        <div className="flex">
          <div className="record-content-desc-title">방식</div>
          <div className="record-content-desc-info">
            {makeCatchMethodDetailText(
              post?.catchMethodType || '',
              post?.catchMethodEtc || '',
            )}
          </div>
        </div>
      )}
      {!!makeCatchBaitText && (
        <div className="flex">
          <div className="record-content-desc-title">옵션</div>
          <div className="record-content-desc-info">{makeCatchBaitText}</div>
        </div>
      )}
      {!!makeCatchBaitTypeText && (
        <div className="flex">
          <div className="record-content-desc-title">옵션 타입</div>
          <div className="record-content-desc-info">
            {makeCatchBaitTypeText}
          </div>
        </div>
      )}
      {!!makeCatchBaitColor?.color && (
        <div className="flex items-center">
          <div className="record-content-desc-title">옵션 색상</div>
          {makeCatchBaitColor?.color === 'mix' ? (
            <img
              alt="옵션 색상"
              src={commonBtLurecolorPng}
              width={16}
              height={16}
              className={'w-4 h-4 rounded-full mr-[6px]'}
            />
          ) : (
            <div
              className={'w-4 h-4 rounded-full mr-[6px]'}
              style={{ backgroundColor: makeCatchBaitColor?.color }}
            />
          )}
          <div className="record-content-desc-info">
            {makeCatchBaitColor?.key}
          </div>
        </div>
      )}
      {!!post.categoryCount && (
        <div className="flex">
          <div className="record-content-desc-title">수량</div>
          <div className="record-content-desc-info">
            {post.categoryCount}개
          </div>
        </div>
      )}
      {!!post.categorySize && (
        <div className="flex">
          <div className="record-content-desc-title">최대크기</div>
          <div className="record-content-desc-info">{post.categorySize}cm</div>
        </div>
      )}
      {!!post.categoryWeight && (
        <div className="flex">
          <div className="record-content-desc-title">최대무게</div>
          <div className="record-content-desc-info">
            {post.categoryWeight}kg
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="mt-[36px]">
      <RecordSectionHeader
        title="게시물 정보"
        description="작성자가 남긴 게시물 기록입니다."
      />
      <div
        className="relative mt-[20px] overflow-hidden"
        style={{ height: contentHeight, transition: 'height 250ms ease' }}
      >
        <div ref={contentRef} className="flex flex-col gap-y-[36px]">
          {fieldsContent}
          <WeatherLog post={post} />
          {/* 접힘 시안에는 없다 — 아코디언 안에 둬야 펼쳤을 때만 보인다 */}
          {!!species?.id && !!onOpenCategory && (
            <ItemBookCard
              title={species.title}
              image={species.targetCategoryImage}
              onClick={() => onOpenCategory(species.id)}
            />
          )}
        </div>
        {!expanded && (
          // 접힘 프리뷰 — 실제 첫 필드를 살짝 보여주다 흰색으로 페이드아웃(Figma 확정 그라데이션).
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 100%)',
            }}
          />
        )}
      </div>
      <button
        type="button"
        onClick={(e) => {
          setExpanded((v) => !v);
          // 클릭 후 포커스가 버튼에 남으면 아코디언으로 위치가 바뀔 때 브라우저의
          // focus-follows-scroll 자동 보정이 사용자의 수동 휠 스크롤과 충돌해
          // "스크롤이 먹힌다"로 체감되는 문제가 있어 명시적으로 blur한다.
          e.currentTarget.blur();
        }}
        className="flex items-center justify-center gap-x-[6px] w-full py-[16px] text-[14px] font-semibold text-[#AAAAAA] outline-none focus:outline-none focus-visible:outline-none"
      >
        {expanded ? '접기' : '게시물 상세 더보기'}
        <MoreChevron expanded={expanded} />
      </button>
    </div>
  );
};

export default RecordInfo;
