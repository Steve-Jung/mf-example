import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { FollowToggleButton } from '../common/FollowToggleButton';
import IcRoute from '../icons/IcRoute';
import { convertImageUrl } from '../ItemDetail/utils';

type RecordLocationProps = {
  nickName?: string;
  avatarUrl?: string;
  /** 카테고리 — 시안 2번째 줄 좌측(예: "배스"). id가 있어야 도감을 열 수 있다 */
  species: { id?: number; title: string };
  /** 카테고리명 탭 — 카테고리 도감 상세를 연다 */
  onOpenCategory?: (id: number) => void;
  /** 시안 2번째 줄 우측(예: "부안 청호지") — 전체 주소가 아니라 짧은 스팟명 */
  address: string;
  createdAt: string | Date;
  /** 우측 "길안내" 버튼 */
  onNaviStart: () => void;
  /** 본인 게시물이면 false — 팔로우 버튼을 렌더하지 않는다 */
  canFollow?: boolean;
  isFollowing?: boolean;
  isFollowPending?: boolean;
  onToggleFollow?: () => void;
};

const RecordLocation = ({
  nickName,
  avatarUrl,
  species,
  onOpenCategory,
  address,
  createdAt,
  onNaviStart,
  canFollow = false,
  isFollowing = false,
  isFollowPending = false,
  onToggleFollow,
}: RecordLocationProps) => {
  return (
    <div className="flex items-center justify-between gap-x-[8px] px-[20px]">
      <div className="flex items-center gap-x-[12px] min-w-0">
        <div className="shrink-0 w-[38px] h-[38px] rounded-full overflow-hidden border border-black/[0.06] bg-[#F3F3F3]">
          {avatarUrl && (
            <img
              src={convertImageUrl(avatarUrl, 100) ?? undefined}
              alt={nickName ?? ''}
              className="w-full h-full object-cover"
            />
          )}
        </div>
        <div className="flex flex-col gap-y-[4px] min-w-0">
          <div className="flex items-center gap-x-[7px]">
            <span className="text-[14px] font-semibold text-[#191919] truncate">
              {nickName}
            </span>
            <span className="shrink-0 text-[12.5px] font-medium text-[#AAAAAA]">
              {format(new Date(createdAt || ''), 'yyyy. MM. dd', {
                locale: ko,
              })}
            </span>
            {canFollow && onToggleFollow && (
              <FollowToggleButton
                isFollowing={isFollowing}
                onClick={onToggleFollow}
                disabled={isFollowPending}
              />
            )}
          </div>
          <div className="flex items-center gap-x-[6px]">
            {species.id && onOpenCategory ? (
              <button
                type="button"
                onClick={() => onOpenCategory(species.id as number)}
                className="text-[14px] font-medium text-[#767676]"
              >
                {species.title}
              </button>
            ) : (
              <span className="text-[14px] font-medium text-[#767676]">
                {species.title}
              </span>
            )}
            {!!address && (
              <>
                <i className="w-[1px] h-[12px] bg-[#EEEEEE]" />
                <span className="text-[14px] font-medium text-[#767676] truncate">
                  {address}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onNaviStart}
        aria-label="길안내"
        className="flex shrink-0 flex-col items-center justify-center gap-[4px] rounded-[4px] px-[8px]"
        style={{ width: 47, height: 40 }}
      >
        <IcRoute />
        <span className="text-[12px] font-medium leading-[14px] tracking-[-0.02em] text-[#555555]">
          길안내
        </span>
      </button>
    </div>
  );
};

export default RecordLocation;
