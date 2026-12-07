import type { SearchPostsBySpotItem } from '@/types/map';
import { convertImageUrl } from '@/utils/imageUtils';
import { format, getYear } from 'date-fns';

interface PostListItemProps {
  item: SearchPostsBySpotItem;
  /** 서버가 아직 이 스팟으로 매칭 확인해주지 않은 낙관적 업데이트 항목 */
  isPending?: boolean;
  /** isPending일 때 배지 문구 — 기본 "등록중", 수정 중이면 "수정중" */
  pendingLabel?: string;
  onClick: () => void;
}

function formatCatchDate(item: SearchPostsBySpotItem): string {
  const raw = item.catchDate || item.createdAt;
  if (!raw) return '';
  try {
    const date = new Date(raw);
    const currentYear = getYear(new Date());
    const catchYear = getYear(date);
    if (catchYear === currentYear) {
      return format(date, 'M월 d일');
    }
    return format(date, 'yy년 M월 d일');
  } catch {
    return '';
  }
}

function buildTitle(item: SearchPostsBySpotItem): string {
  if (item.categoryTitle) {
    return item.categorySize
      ? `${item.categoryTitle} ${item.categorySize}cm`
      : item.categoryTitle;
  }
  return item.spotName || '';
}

function buildMethodParts(item: SearchPostsBySpotItem): string[] {
  return [
    item.catchMethodType,
    item.lureKind || item.liveBaitKind || item.pasteBaitEtc,
  ].filter(Boolean) as string[];
}

export default function PostListItem({
  item,
  isPending,
  pendingLabel = '등록중',
  onClick,
}: PostListItemProps) {
  // 등록중 항목도 방금 입력한 카테고리/크기/조법을 optimisticItem에 이미 담고 있으므로
  // 확정 항목과 동일하게 상세를 노출하고, "등록중" 배지로만 구분한다.
  const title = buildTitle(item);
  const dateLabel = formatCatchDate(item);
  const methodParts = buildMethodParts(item);
  const hasMethod = methodParts.length > 0 || !!item.rigColorLabel;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'flex w-full items-center gap-4 py-[10px] text-left',
        isPending ? 'opacity-70' : '',
      ].join(' ')}
    >
      {/* 썸네일 */}
      <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[4px] bg-[#E7E7E7]">
        {item.mainImage ? (
          <img
            src={convertImageUrl(item.mainImage, 300) ?? item.mainImage}
            alt={title || '게시물 사진'}
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      {/* 정보 영역 */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {/* 카테고리 + 크기 */}
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[15px] font-semibold leading-[18px] text-[#363636]">
            {title}
          </span>
          {isPending && (
            <span className="shrink-0 rounded-[3px] bg-[#F3F3F3] px-[6px] py-[2px] text-[11px] font-medium leading-[1.19] text-[#9CA3AF]">
              {pendingLabel}
            </span>
          )}
        </div>

        {/* Sub-info */}
        <div className="flex flex-col gap-1">
          {/* 닉네임 · 날짜 */}
          {(item.userNickName || dateLabel) && (
            <div className="flex items-center gap-1.5">
              {item.userNickName && (
                <span className="text-[13px] font-medium leading-[16px] text-[#767676]">
                  {item.userNickName}
                </span>
              )}
              {item.userNickName && dateLabel && (
                <span className="h-[10px] w-px shrink-0 bg-[#E7E7EC]" />
              )}
              {dateLabel && (
                <span className="text-[13px] font-medium leading-[16px] text-[#767676]">
                  {dateLabel}
                </span>
              )}
            </div>
          )}

          {/* 조법 · 준비물 컬러 */}
          {hasMethod && (
            <div className="flex items-center">
              {methodParts.length > 0 && (
                <span className="text-[13px] font-normal leading-[16px] text-[#767676]">
                  {methodParts.join(' ∙ ')}
                </span>
              )}
              {item.rigColorLabel && (
                <div className="flex items-center gap-1 pl-2">
                  <span className="relative h-3 w-3 shrink-0 overflow-hidden rounded-full">
                    {item.rigColorHex === 'mix' ? (
                      <>
                        <span className="absolute left-0 top-0 h-3 w-1 bg-[#FF0000]" />
                        <span className="absolute left-1 top-0 h-3 w-1 bg-[#006AFF]" />
                        <span className="absolute left-2 top-0 h-3 w-1 bg-[#FFC800]" />
                      </>
                    ) : (
                      <span
                        className="absolute inset-0"
                        style={{
                          backgroundColor: item.rigColorHex ?? '#CCCCCC',
                        }}
                      />
                    )}
                  </span>
                  <span className="text-[13px] font-normal leading-[16px] text-[#767676]">
                    {item.rigColorLabel}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
