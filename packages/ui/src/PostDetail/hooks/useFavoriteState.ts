import { useQuery, useMutation } from '@apollo/client';
import { useAuthStore } from '@mf-project/global-state';
import {
  MAP_BOOKMARKS,
  MAP_BOOKMARK_CREATE,
  MAP_BOOKMARK_DELETE,
} from '../gql';
import {
  refreshAfAccessToken,
  isUnauthenticatedError,
} from '@mf-project/api-client';
import type { MapBookmark, MapBookmarksResult } from '../bookmarkTypes';
// 즐겨찾기 대상 탭 — map 스토어와 같은 유니온이어야 한다
export type MapTabType =
  'spot' | 'post' | 'item' | 'live' | 'store' | 'bookmark';
import { useMemo, useCallback } from 'react';

/**
 * 401(UNAUTHENTICATED) 시 accessToken을 재발급하고 1회만 재시도한다 — useCreatePost.ts와
 * 동일한 패턴. 네이티브 웹뷰 재진입 직후 user/refreshToken은 동기로 복원되지만 accessToken은
 * refreshAfAccessToken()이 await 없이 비동기로 채우는 레이스 컨디션이 있어, 그 사이 즐겨찾기를
 * 누르면 Authorization 헤더 없이 요청이 나가 401이 난다. refreshToken은 이미 상태에 있으므로
 * 여기서 즉석으로 accessToken을 받아와 재시도한다.
 */
const withAuthRetry = async <T>(run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (err) {
    if (!isUnauthenticatedError(err)) throw err;
    const newToken = await refreshAfAccessToken();
    if (!newToken) throw err;
    return run();
  }
};

// 탭 → 백엔드 type 문자열 매핑.
const TAB_TYPE: Partial<Record<MapTabType, NonNullable<MapBookmark['type']>>> =
  {
    spot: 'point',
    post: 'post',
    item: 'type1',
    live: 'live',
    store: 'store',
  };

// 탭 → 생성 시 채울 id 필드명. 상품(장소) 즐겨찾기는 장소 단위 버튼 하나뿐이라 개별 배가 아닌
// placeId로 식별한다(백엔드 반영 완료).
const TAB_ID_FIELD: Partial<Record<MapTabType, string>> = {
  spot: 'spotBoundaryId',
  post: 'postId',
  item: 'placeId',
  live: 'liveId',
  store: 'storeId',
};

/** 즐겨찾기 키: "type:entityId" — 클러스터 훅에서도 마커 자체 id로 동일하게 생성해 매칭한다. */
export const favKey = (type: string, entityId: number): string =>
  `${type}:${entityId}`;

/** MapBookmark에서 type에 맞는 엔티티 id를 뽑는다. */
const entityIdOf = (b: MapBookmark): number | null => {
  switch (b.type) {
    case 'point':
      return b.spotBoundaryId;
    case 'post':
      return b.postId;
    case 'type1':
      return b.placeId;
    case 'live':
      return b.liveId;
    case 'store':
      return b.storeId;
    default:
      return null;
  }
};

export interface ToggleFavoriteParams {
  latitude: number;
  longitude: number;
  title?: string;
  address?: string;
  /** 탭에 맞는 엔티티 id — spotBoundaryId/postId/placeId(상품)/liveId/storeId */
  entityId: number;
}

/**
 * 지도 즐겨찾기 상태 훅.
 * - folderId를 설정하지 않는다(기본 폴더 저장 — 폴더 모델 폐기).
 * - favoriteKeySet: "type:entityId" 형태의 즐겨찾기 키 집합(마커 렌더링용).
 * - isFavorite: 특정 엔티티가 즐겨찾기인지 확인.
 * - toggle: 즐겨찾기 추가/해제(서버 영속화).
 */
const useFavoriteState = () => {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? null;

  const { data: bookmarksData, refetch: refetchBookmarks } =
    useQuery<MapBookmarksResult>(MAP_BOOKMARKS, {
      variables: {
        limit: 2000,
        offset: 0,
        where: { userId },
      },
      skip: !userId,
      fetchPolicy: 'cache-and-network',
    });

  const [createBookmark] = useMutation(MAP_BOOKMARK_CREATE);
  const [deleteBookmark] = useMutation(MAP_BOOKMARK_DELETE);

  const allBookmarks = bookmarksData?.mapBookmarks?.result ?? [];

  /** 즐겨찾기 키 집합: "type:entityId" */
  const favoriteKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const b of allBookmarks) {
      const id = entityIdOf(b);
      if (b.type && id != null) set.add(favKey(b.type, id));
    }
    return set;
  }, [allBookmarks]);

  /** 키 → 북마크 자체 id 맵 — type1/live/store 삭제 시 필요(삭제 뮤테이션에
   * placeId/liveId/storeId 인자가 없어 범용 id로만 삭제 가능). */
  const bookmarkIdMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of allBookmarks) {
      const id = entityIdOf(b);
      if (b.type && id != null) map.set(favKey(b.type, id), b.id);
    }
    return map;
  }, [allBookmarks]);

  const isFavorite = useCallback(
    (tab: MapTabType, entityId: number): boolean => {
      const type = TAB_TYPE[tab];
      if (!type) return false;
      return favoriteKeySet.has(favKey(type, entityId));
    },
    [favoriteKeySet],
  );

  /** 즐겨찾기 토글(로그인 필요, 호출 전 로그인 체크 권장) */
  const toggle = useCallback(
    async (tab: MapTabType, params: ToggleFavoriteParams) => {
      if (!userId) return;
      const type = TAB_TYPE[tab];
      const idField = TAB_ID_FIELD[tab];
      if (!type || !idField) return;

      const { latitude, longitude, title, address, entityId } = params;
      const key = favKey(type, entityId);

      if (favoriteKeySet.has(key)) {
        // 즐겨찾기 해제 — post/point는 엔티티 id로 직접, 나머지는 북마크 자체 id로.
        if (type === 'post') {
          await withAuthRetry(() =>
            deleteBookmark({ variables: { userId, postId: entityId } }),
          );
        } else if (type === 'point') {
          await withAuthRetry(() =>
            deleteBookmark({
              variables: { userId, spotBoundaryId: entityId },
            }),
          );
        } else {
          const bookmarkId = bookmarkIdMap.get(key);
          if (!bookmarkId) return;
          await withAuthRetry(() =>
            deleteBookmark({ variables: { userId, id: bookmarkId } }),
          );
        }
      } else {
        // 즐겨찾기 추가 — folderId 없음(기본 폴더).
        await withAuthRetry(() =>
          createBookmark({
            variables: {
              createInput: {
                userId,
                type,
                latitude,
                longitude,
                ...(title && { title }),
                ...(address && { address }),
                [idField]: entityId,
              },
            },
          }),
        );
      }
      await refetchBookmarks();
    },
    [
      userId,
      favoriteKeySet,
      bookmarkIdMap,
      deleteBookmark,
      createBookmark,
      refetchBookmarks,
    ],
  );

  return { favoriteKeySet, isFavorite, toggle };
};

export default useFavoriteState;
