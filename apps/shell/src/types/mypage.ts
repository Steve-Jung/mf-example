/** GET /profile/{userId}/summary (token-api) 응답 data — packages/types User와 별개로,
 *  마이페이지 화면 전용 최신 프로필 스냅샷을 담는다. */
export interface ProfileSummary {
  userNickName: string;
  userBiography: string;
  userProfileImage: string;
  userWebsite: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
  badgeCount: number;
  circleCount: number;
}

/** token-api 공용 응답 래퍼 — { code, message, data } */
export interface ProfileSummaryResponse {
  code: string;
  message: string;
  data: ProfileSummary;
}

/** item-api 공용 응답 래퍼 — { status, message, response, total } */
export interface ItemApiResponse<T> {
  status: number;
  message: string;
  response: T;
  total: number;
}

/** GET /usr/mypage/favoriteCnt — 상품 합계 */
export interface MyPageFavoriteCnt {
  favorite_cnt: number;
  move_url: string;
}
