export interface UserData {
  id: number;
  internalUserId?: number;
  mobilePhone: string;
  email?: string;
  nickName?: string;
  profileImage?: string;
  loginType?: string;
  isMyFollowing?: boolean;
  nation?: string;
  biography: string;
  website: string;
  isChallengeDone?: boolean;
  goalCount?: number;
  doneCount?: number;
  progressText?: string;
  createdAt?: Date;
  isDelete?: boolean;
  badgeImage?: string;
}

export interface PostResult {
  post: PostDetailData;
}

/**
 * 검수(auditStatus)가 끝나 수정/삭제가 막히는 값들 — 새로 등록/수정 직후엔 'standby',
 * 배치 검수를 통과하면 'normal' 또는 'feed'로 바뀌는데 이 상태부터는 updatePost/
 * deletePost 모두 서버가 거부한다("cannot update post, because of audit status").
 * 값이 String 스칼라라 서버가 새 상태를 추가할 수도 있어 이 목록에 정확히 있을 때만 잠금으로
 * 간주한다(모르는 값은 느슨하게 "아직 잠기지 않음"으로 취급).
 */
export const AUDIT_LOCKED_STATUSES = ['normal', 'feed'] as const;

export interface PostDetailData {
  id: number;
  accuseCount: number;
  auditStatus: string;
  user: UserData;
  isMyClap: boolean;
  /** clapsCount는 서버가 채우지 않는다 — 응원 수는 이 집계가 정본 */
  postClapsResult?: { total: number | null } | null;
  postCommentsResult?: { displayTotal: number | null } | null;
  images?: string[];
  mainImage: string;
  title?: string;
  category?: Category;
  hasVoteResult?: boolean;
  note: string | null;
  address?: string | null;
  smallAddress?: string;
  seaName?: string | null;
  seaNameDetail?: string | null;
  spotName: string | null;
  spotNameDetail: string | null;
  latitude: number;
  longitude: number;
  isHorizontal: boolean;
  geohash: number;
  baitType?: string;
  baitDetail?: string;
  baitEtc?: string;
  isCleaning?: boolean;
  isMyMapBookmark?: boolean;
  isReleasedByClosedSeason?: boolean;
  isReleasedByLimitedSize?: boolean;
  isWeeklyBest?: boolean;
  isHallOfFame?: boolean;
  isPick2?: boolean;
  createdAt: Date;
  updatedAt?: Date;
  categorySize: number;
  categoryWeight: number;
  categoryCount: number;
  hashtags?: string[];
  honeyTipType?: string;
  honeyTipDetail?: string;
  honeyTipImages?: string[];
  locationType?: string;
  locationDetail?: string;
  locationEtc?: string;
  catchMethodType?: string;
  catchMethodDetail?: string;
  catchMethodEtc?: string;
  catchDate?: Date;
  mapCaptureImage?: string;
  weatherShot?: WeatherShot;
  liveBaitKind?: string;
  liveBaitKindEtc?: string;
  liveBaitType?: string;
  liveBaitTypeEtc?: string;
  pasteBait?: string;
  pasteBaitEtc?: string;
  lureKind?: string;
  lureType?: string;
  lureTypeEtc?: string;
  lureColor?: string;
  lureKindEtc?: string;
  etcBait?: string;
  type1Name?: string;
  type1Id?: number;
  placeName?: string;
  placeId?: number;
  partnerProductId?: number;
}

export interface Category {
  id: number;
  title: string;
  ordoName: string;
  mainImage: string;
  nameAlias: string;
  nameAliasFound: string;
  familiaName: string;
  categoryProhibit: CategoryProhibit;
  locationType: string;
  categoryCooking: string;
  categoryFeature: string;
  nameScientific: string;
  targetCategoryImage: string;
  itemBookId: number;
}

export interface CategoryProhibit {
  startCloseSeason?: string;
  endCloseSeason?: string;
  limitedSize?: number;
}

export interface WeatherShot {
  createdAt?: string;
  id?: number;
  lat?: number;
  lon?: number;
  updatedAt?: string;
  weather?: Record<string, any>;
  weatherDate?: string;
}

export interface Tide {
  date: string; // 날짜 YYYYMMDD
  time: string; // 시각 HH:mm
  level: string; // 조위 높이 cm
  type: string; // 만조/간조
  tide1: string; // 조건식1 (예: N물)
  tide2: string; // 조건식2
  tidalrange: string; // 조차 cm (부호 있음, +상승/-하강)
}

export interface Weather {
  date?: Date;
  time: string; // 시각 YYYYMMDDHH
  wd?: string; // 풍향
  ws?: string; // 풍속 m/s
  wx?: string; // 날씨상태
  hum?: string; // 습도 %
  temp?: string; // 기온 °C
  stemp?: string; // 체감기온 °C
  prep?: string; // 강수량 mm
  press?: string; // 기압 hPa
  sea_temp?: string; // 수온 °C
  waveht?: string; // 파고 m
  sunrise?: string; // 일출 시각
  sunset?: string; // 일몰 시각
  waveprd?: string; // 파주기 초
  wavedir?: string; // 파향
  tideHt?: string; // 조위 cm
}

/**
 * 게시물 상세가 호스트 앱에 위임하는 동작들. 지도 카메라·URL 스키마처럼 apps/demo2만 아는 것은
 * 여기로 주입받는다.
 */
export interface PostDetailNavigation {
  /** 지도 카메라 저장 + 경로 미리보기 URL 전환이 필요하다. categoryName은 경로 화면 라벨용 */
  onNaviStart: (categoryName?: string) => void;
  /** 수정폼 진입 전 복귀 지점 캡처가 필요하다 */
  onEdit: () => void;
  onShare: () => void;
  onFindWay: () => void;
  /** 댓글 전체 시트 열기 */
  onOpenComments: () => void;
  /** 상품 상세 열기 */
  onOpenCompany: (type: 'type1' | 'type2', idx: number) => void;
  /** 카테고리 도감 상세 열기 — 미지정이면 카테고리명이 링크가 되지 않는다 */
  onOpenCategory?: (id: number) => void;
  onRequireLogin: () => void;
  onClose?: () => void;
  onDeleted?: () => void;
  onModerated?: () => void;
  /** 숨김/차단 낙관 반영 */
  onHidden?: (postId: number) => void;
  onBlocked?: (userId: number) => void;
}
