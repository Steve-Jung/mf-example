// 즐겨찾기 type 값 — 백엔드 CreateMapBookmarkInput/MapBookmark 공통.
// ad-hoc(직접입력) / point(스팟) / type2(장소) / partner(파트너) / post(게시물) /
// preference(선호장소) / type1(상품) / live / store(매장)
export type MapBookmarkType =
  | 'ad-hoc'
  | 'point'
  | 'type2'
  | 'partner'
  | 'post'
  | 'preference'
  | 'type1'
  | 'live'
  | 'store';

export type MapBookmark = {
  id: number;
  type: MapBookmarkType | null;
  postId: number | null;
  spotBoundaryId: number | null;
  placeId: number | null;
  liveId: number | null;
  storeId: number | null;
  latitude: number;
  longitude: number;
  title: string | null;
  address: string | null;
};

export interface MapBookmarksResult {
  mapBookmarks: {
    offset: number;
    total: number;
    result: MapBookmark[];
  };
}
