import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import {
  getSearchPostsBySpot,
  getSearchPosts,
} from '@/utils/apis/search';
import usePostSubmitStore, {
  MIN_EDIT_PENDING_MS,
} from '@/store/usePostSubmitStore';
import usePostExcludeStore from '@/store/usePostExcludeStore';

const useGetPostsBySpot = (
  spotId?: string | number | null,
) => {
  const spotKey = spotId != null ? String(spotId) : null;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['searchPostsBySpot', spotId],
    queryFn: async () => getSearchPostsBySpot(spotId!),
    enabled: !!spotId,
    // 게시물 등록 완료 후 스팟 모달로 돌아오는 순간 spotId가 null→값으로 바뀌면서
    // 이 쿼리가 비활성→활성으로 전환된다. staleTime=0(기본값)이면 이 재활성화 자체가 "마운트
    // 시 재조회"로 취급돼 즉시 자체 refetch가 발동하는데, 이때 서버가 아직 새 게시물을 반영
    // 못 했으면 그 응답이 방금 등록한 항목이 잠깐이라도 보일 틈 없이 곧바로 옛 데이터로
    // 대체해버린다. staleTime을 둬서 이 자동 재조회를 억제한다.
    staleTime: 10_000,
  });

  // TODO: /search/posts-by-spot이 카테고리명·기법·준비물 필드를 직접 내려주게 되면
  // (백엔드 검색 인덱스 반영 예정) 이 배치 병합 조회는 제거하고 data.result를 그대로 쓴다.
  // 그 전까지는 같은 id로 /search/posts를 한 번 더 조회해 리스트 아이템에 병합한다.
  const resultIds = useMemo(
    () => (data?.result ?? []).map((item) => item.id),
    [data],
  );
  const idsKey = resultIds.join(',');

  const { data: detailList } = useQuery({
    queryKey: ['searchPostsDetail', idsKey],
    queryFn: async () => getSearchPosts(idsKey),
    enabled: resultIds.length > 0,
    staleTime: 10_000,
  });

  const detailById = useMemo(() => {
    const map = new Map<number, NonNullable<typeof detailList>[number]>();
    (detailList ?? []).forEach((d) => map.set(d.id, d));
    return map;
  }, [detailList]);

  const pendingPosts = usePostSubmitStore((s) => s.pendingPosts);
  const pendingForThisSpot = useMemo(
    () =>
      spotKey
        ? pendingPosts.filter((p) => p.spotId === spotKey)
        : [],
    [pendingPosts, spotKey],
  );

  // 서버 응답이 새로 들어올 때마다(자연 refetch든 usePendingPostPolling이든) pending 중
  // 이미 서버가 이 스팟으로 확인해준 항목은 confirmed로 표시한다 — "등록중" 표시가 실제 확정
  // 여부와 항상 일치하도록. 완전 삭제는 하지 않는다: 이 리스트는 by-spot 응답 기준으로 이미
  // 확정 항목을 자연스럽게 서버 데이터로 대체해 보여주지만(stillPending 필터링), 같은 store를
  // 지도 마커(useMergedMapPosts)도 공유하므로 여기서 완전히 지우면 지도 쪽 전국 조회가
  // 아직 이 id를 못 받아온 순간 마커가 사라지는 공백이 생긴다. 실제 삭제는
  // useMergedMapPosts의 dedup(지도 자체 serverIds 기준)에서만 한다.
  useEffect(() => {
    if (!data?.result || !spotKey || pendingForThisSpot.length === 0) return;
    const confirmedIds = new Set(data.result.map((item) => item.id));
    pendingForThisSpot.forEach(({ item, confirmed, mode, startedAt }) => {
      if (confirmed || !confirmedIds.has(item.id)) return;
      // 수정(mode='edit')은 id가 애초부터 검색 결과에 있으므로(수정 전 데이터) id 존재만으로
      // 확정 처리하면 "수정중" 표시가 나타나자마자 사라진다 — 최소 유지 시간을 강제한다.
      if (
        mode === 'edit' &&
        Date.now() - (startedAt ?? 0) < MIN_EDIT_PENDING_MS
      ) {
        return;
      }
      usePostSubmitStore
        .getState()
        .markPendingPostConfirmed(spotKey, item.id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, spotKey]);

  // 신고/숨김/차단으로 낙관 제외한 게시물id·차단한 사용자id — 리스트에서 즉시 감춘다.
  const hiddenIds = usePostExcludeStore((s) => s.hiddenIds);
  const blockedUserIds = usePostExcludeStore((s) => s.blockedUserIds);
  const isExcluded = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const blockedSet = new Set(blockedUserIds);
    return (log: { id: number; userId?: number }) =>
      hiddenSet.has(log.id) ||
      (log.userId != null && blockedSet.has(log.userId));
  }, [hiddenIds, blockedUserIds]);

  // 수정 대기 중(mode='edit', 아직 미확정)인 항목 — 서버 응답엔 이미 id가 존재하므로(수정 전
  // 데이터) stillPending(신규 등록 전용)과 달리 여기서는 해당 서버 항목에 최신 입력값을
  // 덮어써서 보여준다. 실제 배치 반영 확인은 아래 confirmed 마킹 effect가 담당.
  const editPendingById = useMemo(() => {
    const map = new Map<number, (typeof pendingForThisSpot)[number]['item']>();
    pendingForThisSpot.forEach((p) => {
      if (p.mode === 'edit' && !p.confirmed) map.set(p.item.id, p.item);
    });
    return map;
  }, [pendingForThisSpot]);

  const posts = useMemo(() => {
    const serverResult = (data?.result ?? [])
      .map((item) => {
        const detail = detailById.get(item.id);
        const merged = detail
          ? {
              ...item,
              categoryTitle:
                detail.categoryTitle || item.categoryTitle,
              catchMethodType: detail.catchMethodType || item.catchMethodType,
              lureKind: detail.lureKind || item.lureKind,
              liveBaitKind: detail.liveBaitKind || item.liveBaitKind,
              pasteBaitEtc: detail.pasteBaitEtc || item.pasteBaitEtc,
            }
          : item;
        const editPending = editPendingById.get(item.id);
        return editPending ? { ...merged, ...editPending } : merged;
      })
      .filter((item) => !isExcluded(item));
    const serverIds = new Set(serverResult.map((item) => item.id));
    const stillPending = pendingForThisSpot
      .filter((p) => !serverIds.has(p.item.id))
      .filter((p) => !isExcluded(p.item));
    return [...stillPending.map((p) => p.item), ...serverResult];
  }, [data, detailById, pendingForThisSpot, isExcluded, editPendingById]);

  const pendingIds = useMemo(() => {
    const serverIds = new Set((data?.result ?? []).map((item) => item.id));
    return new Set(
      pendingForThisSpot
        .filter((p) => p.mode !== 'edit' && !serverIds.has(p.item.id))
        .map((p) => p.item.id),
    );
  }, [data, pendingForThisSpot]);

  // 수정중 배지 표시 대상(클릭은 차단하지 않음 — 이미 실재하는 게시물이라 상세 진입 가능)
  const editPendingIds = useMemo(
    () => new Set(editPendingById.keys()),
    [editPendingById],
  );

  return {
    data,
    isLoading,
    isError,
    refetch,
    posts,
    total: posts.length,
    pendingIds,
    editPendingIds,
  };
};

export default useGetPostsBySpot;
