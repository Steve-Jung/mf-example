import usePostSubmitStore from '@/store/usePostSubmitStore';
import usePostExcludeStore from '@/store/usePostExcludeStore';
import { SearchMapMarkerData } from '@/types/map';
import { useEffect, useMemo } from 'react';
import useGetSearchMap from './useGetSearchMap';

// 서버(/search/map/posts)는 전국 일괄 조회라 같은 스팟이 항상 동일한 id·좌표·순서로
// 온다는 보장이 없다. 그래서 등록/폴링 과정에서 서버 전체를 재조회하지 않고, pending
// (sessionStorage, usePostSubmitStore) 항목만 오버레이로 얹는다 — 처음 그려진 마커
// 집합은 그대로 두고 오직 등록중 마커만 추가·제거한다.
//
// pending.spotId는 스팟 모달 경유 등록(실제 id)과 상단 게시물탭 경유 등록(빈 문자열
// sentinel, pid 없음)을 구분하는 값이지만, 지도 마커 오버레이는 이 구분을 보지 않는다 — 좌표만
// 있으면 어느 경로로 등록됐든 동일하게 표시한다.
const useMergedMapPosts = (enabled = true) => {
  const {
    mapPosts: serverLogs,
    serverIds,
    fetchSearchMap,
    isSearchMapLoading,
  } = useGetSearchMap(enabled);
  const pendingPosts = usePostSubmitStore((s) => s.pendingPosts);
  const removePendingPost = usePostSubmitStore(
    (s) => s.removePendingPost,
  );

  // 신고/숨김/차단으로 낙관 제외한 게시물id·차단한 사용자id — 지도에서 즉시 감춘다.
  const hiddenIds = usePostExcludeStore((s) => s.hiddenIds);
  const blockedUserIds = usePostExcludeStore((s) => s.blockedUserIds);
  const isExcluded = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    const blockedSet = new Set(blockedUserIds);
    return (log: { id: number; userId?: number }) =>
      hiddenSet.has(log.id) ||
      (log.userId != null && blockedSet.has(log.userId));
  }, [hiddenIds, blockedUserIds]);

  // 수정 대기 중(mode='edit', 아직 미확정)인 항목 — create와 달리 id가 이미 serverLogs에
  // 존재하므로(수정 전 데이터) 추가 오버레이가 아니라 해당 마커의 라벨을 "(수정중)"으로
  // 덮어쓰는 방식으로 표시한다.
  const editPendingById = useMemo(() => {
    const map = new Map<number, true>();
    pendingPosts.forEach((p) => {
      if (p.mode === 'edit' && !p.confirmed) map.set(p.item.id, true);
    });
    return map;
  }, [pendingPosts]);

  const visibleServerLogs = useMemo(
    () =>
      serverLogs
        .filter((log) => !isExcluded(log))
        .map((log) =>
          editPendingById.has(log.id)
            ? {
                ...log,
                categoryTitle: `${log.categoryTitle || '게시물'} (수정중)`,
              }
            : log,
        ),
    [serverLogs, isExcluded, editPendingById],
  );

  const pendingMarkers = useMemo(() => {
    const markers: SearchMapMarkerData[] = [];

    pendingPosts.forEach(({ item, confirmed, mode }) => {
      if (item.latitude == null || item.longitude == null) return;
      if (serverIds.has(item.id)) return; // 서버 전체 조회에 이미 등장 — 중복 방지
      if (isExcluded(item)) return; // 신고/숨김/차단으로 낙관 제외

      // confirmed(폴링으로 서버 반영은 확인됐지만 지도 전국 조회엔 아직 미반영)여도 오버레이는
      // 계속 유지한다 — 여기서 빼면 실제 serverLogs가 따라잡기 전까지 마커가 사라지는 공백이
      // 생긴다. "등록중"/"수정중" 접미사만 떼서 확정된 것처럼 보이게 하고, 실제 제거는 아래
      // dedup effect(serverIds 기준)에서만 한다.
      const pendingLabel = mode === 'edit' ? '수정중' : '등록중';
      markers.push({
        id: item.id,
        index: String(item.id),
        latitude: item.latitude,
        longitude: item.longitude,
        catchDate: item.catchDate,
        createdAt: item.createdAt,
        categoryTitle: confirmed
          ? item.categoryTitle || '게시물'
          : `${item.categoryTitle || '게시물'} (${pendingLabel})`,
        userId: item.userId,
      });
    });

    return markers;
  }, [pendingPosts, serverIds]);

  const mapPosts = useMemo(
    () => [...visibleServerLogs, ...pendingMarkers],
    [visibleServerLogs, pendingMarkers],
  );

  // 아직 서버 확인 전(등록중 스타일·클릭 차단 대상)인 것만 — confirmed는 일반 마커처럼 취급.
  const pendingIds = useMemo(
    () =>
      new Set(
        pendingPosts
          .filter((p) => !p.confirmed && !serverIds.has(p.item.id))
          .map((p) => p.item.id),
      ),
    [pendingPosts, serverIds],
  );

  // 서버 응답에 실제로 등장한 pending은 store에서 정리 — 지도만 보는 사용자도 자연스럽게 반영.
  // create는 이게 유일한 완전 삭제 경로다(이 시점엔 serverLogs에 같은 id가 이미 있으므로
  // 마커가 끊김 없이 pending 오버레이→서버 마커로 넘어간다). edit는 id가 애초부터
  // serverLogs에 존재해 이 조건이 항상 참이므로, confirmed(폴링 확인) 후에만 정리한다.
  useEffect(() => {
    pendingPosts.forEach(({ spotId, item, mode, confirmed }) => {
      if (mode === 'edit') {
        if (confirmed) removePendingPost(spotId, item.id);
        return;
      }
      if (serverIds.has(item.id)) {
        removePendingPost(spotId, item.id);
      }
    });
  }, [serverIds, pendingPosts, removePendingPost]);

  return { mapPosts, pendingIds, fetchSearchMap, isSearchMapLoading };
};

export default useMergedMapPosts;
