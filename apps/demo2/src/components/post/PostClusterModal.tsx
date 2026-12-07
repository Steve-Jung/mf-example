import ModalRefFragment from '@/components/modals/ModalRefFragment';
import useGetSearchPosts from '@/hooks/useGetSearchPosts';
import useIsClient from '@/hooks/useIsClient';
import { Fragment, useEffect, useRef, useState } from 'react';
import { PostDetailCore } from '@mf-project/ui';
import usePostDetailNav from '@/hooks/usePostDetailNav';
import { itemDetailApi } from '@/utils/itemDetailHttpAdapter';
import RecentSearchPost from './RecentSearchPost';

const ANIM_DURATION = 280;

interface PostClusterModalProps {
  markerItemIds: string;
  latitude: number;
  longitude: number;
  detailId: number | null;
}

const PostClusterModal = (props: PostClusterModalProps) => {
  const { markerItemIds, latitude, longitude, detailId } = props;
  const isClient = useIsClient();

  const { searchPosts } = useGetSearchPosts(markerItemIds);

  // showDetail: CSS transition 트리거 (detailId 마운트 후 rAF로 true)
  const [showDetail, setShowDetail] = useState(false);
  // prevDetailId: 슬라이드 아웃 중에도 이전 컨텐츠 유지
  const prevDetailIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (detailId !== null && detailId !== undefined) {
      prevDetailIdRef.current = detailId;
      requestAnimationFrame(() => setShowDetail(true));
    } else {
      setShowDetail(false);
    }
  }, [detailId]);

  const activeDetailId = detailId ?? prevDetailIdRef.current;
  // 훅은 early return보다 위에 있어야 한다 — 렌더마다 훅 개수가 같아야 하기 때문
  const detailNav = usePostDetailNav({
    detailId: activeDetailId ?? 0,
    latitude,
    longitude,
  });

  if (!isClient) return null;

  return (
    <ModalRefFragment>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        {/* 리스트 패널 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflowY: 'auto',
            transition: `transform ${ANIM_DURATION}ms ease`,
            transform: showDetail ? 'translateX(-100%)' : 'translateX(0)',
          }}
        >
          <div className="px-[18px] pb-[20px]">
            {searchPosts.map((item, index) => (
              <Fragment key={`post-${item.id}`}>
                {index !== 0 && <hr className="bg-[#f3f3f3] my-[10px]" />}
                <RecentSearchPost
                  postItem={item}
                  clusterLatitude={latitude}
                  clusterLongitude={longitude}
                />
              </Fragment>
            ))}
          </div>
        </div>

        {/* 상세 패널 (리스트 항목 클릭 시 우→좌 슬라이드) */}
        {activeDetailId !== null && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              overflowY: 'auto',
              transition: `transform ${ANIM_DURATION}ms ease`,
              transform: showDetail ? 'translateX(0)' : 'translateX(100%)',
            }}
          >
            <PostDetailCore
              detailId={activeDetailId}
              latitude={latitude}
              longitude={longitude}
              nav={detailNav}
              api={itemDetailApi}
            />
          </div>
        )}
      </div>
    </ModalRefFragment>
  );
};

export default PostClusterModal;
