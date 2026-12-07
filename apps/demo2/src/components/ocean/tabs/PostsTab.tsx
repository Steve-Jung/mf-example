import useGetPostsBySpot from '@/hooks/useGetPostsBySpot';
import { showToast } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { useSearchParams } from '@modern-js/runtime/router';
import PostListItem from './PostListItem';

interface PostsTabProps {
  spotId?: string | null;
  latitude: number;
  longitude: number;
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
      <p className="text-base font-semibold text-[#111827]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-[#6B7280]">{description}</p>
    </div>
  );
}

/**
 * 스팟모달 게시물탭 — 리스트만 렌더한다. 상세는 더 이상 이 안에서 인라인으로 뜨지 않고,
 * 상단 게시물탭과 동일하게 URL(clog/clat/clng) → PostSheet(별도 모달)로 뜬다.
 * (진입 경로 통일 — 히스토리/모더레이션/수정 복귀를 한 곳에서 공통 처리하기 위함)
 */
export default function PostsTab({
  spotId,
  latitude,
  longitude,
}: PostsTabProps) {
  const { posts, isLoading, isError, pendingIds, editPendingIds } =
    useGetPostsBySpot(spotId);
  const [, setSearchParams] = useSearchParams();
  const openOverlay = useOverlayNavigate();

  const openDetail = (id: number) => {
    openOverlay((prev) => {
      const next = new URLSearchParams(prev);
      next.set('clog', String(id));
      next.set('clat', String(latitude));
      next.set('clng', String(longitude));
      return next;
    });
  };

  if (!spotId) {
    return (
      <EmptyState
        title="게시물 정보를 불러올 수 없습니다."
        description="상품 스팟 식별자가 없어 게시물 목록을 조회하지 못했습니다."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-[#9CA3AF]">
        게시물을 불러오는 중입니다.
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="게시물 정보를 가져오지 못했습니다."
        description="잠시 후 다시 시도해 주세요."
      />
    );
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        title="등록된 게시물이 없습니다."
        description="이 스팟의 최근 게시물이 등록되면 여기에서 바로 확인할 수 있습니다."
      />
    );
  }

  return (
    <div className="bg-white px-6">
      <div className="divide-y divide-[#F3F3F3]">
        {posts.map((item) => (
          <PostListItem
            key={item.id}
            item={item}
            isPending={pendingIds.has(item.id) || editPendingIds.has(item.id)}
            pendingLabel={editPendingIds.has(item.id) ? '수정중' : '등록중'}
            onClick={() =>
              pendingIds.has(item.id)
                ? showToast({ message: '게시물 등록중입니다.' })
                : openDetail(item.id)
            }
          />
        ))}
      </div>
    </div>
  );
}
