import { SearchPost, SearchMapMarkerData } from '@/types/map';
import { convertImageUrl } from '@/utils/imageUtils';
import { buildOceanSearch } from '@/hooks/useOceanSheetParams';
import { MAP_SEARCH_POSTS_QUERY_KEY } from '@/hooks/useGetSearchMap';
import { useNaviStore } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useSearchParams } from '@modern-js/runtime/router';
import { useMemo } from 'react';
import { useRequireLocation } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';

interface RecentSearchPostProps {
  postItem: SearchPost;
  clusterLatitude?: number;
  clusterLongitude?: number;
  onSelect?: (id: number) => void;
}

const RecentSearchPost = (props: RecentSearchPostProps) => {
  const { postItem, clusterLatitude, clusterLongitude, onSelect } = props;
  const [searchParams, setSearchParams] = useSearchParams();
  const openOverlay = useOverlayNavigate();
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);
  const queryClient = useQueryClient();
  const { requireLocation } = useRequireLocation();
  const { requireLogin } = useRequireLogin();

  const getCatchMethodType = useMemo(() => {
    return `${postItem.catchMethodType} ${postItem.liveBaitKind ? `・ ${postItem.liveBaitKind}` : ''}${
      postItem.lureKind ? `・ ${postItem.lureKind}` : ''
    }${postItem.pasteBaitEtc ? `・ ${postItem.pasteBaitEtc}` : ''}`;
  }, [postItem]);

  const postImageAlt = useMemo(() => {
    const date = postItem.createdAt || postItem.catchDate;
    const formattedDate = date ? `${format(date, 'yyyy년 MM월 dd일')} ` : '';
    return `${formattedDate}${postItem.address}에서 잡힌 ${postItem.categoryTitle} 게시물 스팟 사진`;
  }, [postItem]);

  const onClickPostDetail = () => {
    if (onSelect) {
      onSelect(postItem.id);
      return;
    }
    openOverlay((prev) => {
      const next = new URLSearchParams(prev);
      next.set('detail', String(postItem.id));
      return next;
    });
  };

  const onClickNavi = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // react-query 캐시에서 좌표 조회, 없으면 cluster 위치 fallback
    const cached = queryClient.getQueryData<SearchMapMarkerData[]>(
      MAP_SEARCH_POSTS_QUERY_KEY,
    );
    const markerData = cached?.find((d) => d.id === postItem.id);
    const lat = markerData?.latitude ?? clusterLatitude;
    const lon = markerData?.longitude ?? clusterLongitude;
    if (!lat || !lon) return;
    if (!requireLogin()) return;
    if (!(await requireLocation())) return;

    setSearchParams(
      (prev) => {
        return new URLSearchParams(
          buildOceanSearch(prev, {
            point: `${lat},${lon}`,
            ptype: 'post',
            pid: String(postItem.id),
            pname: postItem.categoryTitle,
            nav: 'routePreview',
          }),
        );
      },
      { replace: false },
    );
    setLoadingRoute(true);
  };

  const primaryDate = postItem.createdAt || postItem.catchDate;
  const formattedPrimaryDate = primaryDate
    ? format(new Date(primaryDate), 'MM월 dd일')
    : '';
  const formattedSmallAddress = postItem.smallAddress
    ? ` ・ ${postItem.smallAddress}`
    : '';

  return (
    <div className="post-item" onClick={onClickPostDetail}>
      <div className="post-desc">
        <div className="post-item-image">
          <img
            alt={postImageAlt}
            src={
              convertImageUrl(postItem.mainImage, 100) ??
              postItem.mainImage
            }
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 flex flex-col gap-y-[8px]">
          <div className="flex-1 flex flex-col gap-y-[4px]">
            <div className="flex items-center gap-x-[7px]">
              <strong className="font-semibold text-[#363636] text-[17px]">
                {postItem.categoryTitle}
              </strong>
              <span className="card-text">{postItem.userNickName}</span>
            </div>
            <p className="card-text">{`${formattedPrimaryDate}${formattedSmallAddress}`}</p>
          </div>

          <p className="card-text">{getCatchMethodType}</p>
        </div>

        {/* 네비 버튼 */}
        <button
          type="button"
          onClick={onClickNavi}
          className="flex-shrink-0 flex items-center justify-center w-[36px] h-[36px] rounded-full bg-blue-500 text-white shadow-sm active:bg-blue-600"
          aria-label="길안내 시작"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default RecentSearchPost;
