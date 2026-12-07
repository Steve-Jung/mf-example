import { daysAgo } from './common';
import { POST_SEED } from './posts';
import type { MockPost } from './posts';
import { postStore } from '../shared/posts';
import { findPort } from '../shared/places';
import { COMMENT_SEED } from './comments';
import type { MockComment } from './comments';
import { SPOTS } from './spots';
import { DEMO_USER_ID } from './users';

export interface MockBookmark {
  id: number;
  userId: number;
  type: string;
  postId: number | null;
  spotBoundaryId: number | null;
  placeId: number | null;
  liveId: number | null;
  storeId: number | null;
  partnerProductId: number | null;
  latitude: number;
  longitude: number;
  title: string | null;
  address: string | null;
  locationType: string | null;
  createdAt: string;
}

export interface MockUserPreference {
  id: number;
  userId: number;
  locationType: string | null;
  styleName: string | null;
  keywords: string[] | null;
  categoryIds: number[];
}

export interface MockExclusion {
  id: number;
  userId: number;
  excludedUserId: number;
  createdAt: string;
}

function spotBookmark(id: number, spotId: number): MockBookmark {
  const spot = SPOTS.find((s) => s.id === spotId) ?? SPOTS[0];
  return {
    id,
    userId: DEMO_USER_ID,
    type: 'point',
    postId: null,
    spotBoundaryId: spot.id,
    placeId: null,
    liveId: null,
    storeId: null,
    partnerProductId: null,
    latitude: spot.latitude,
    longitude: spot.longitude,
    title: spot.name,
    address: spot.address,
    locationType: spot.locationType,
    createdAt: daysAgo(20 - id),
  };
}

function initialBookmarks(): MockBookmark[] {
  const post = POST_SEED[2];
  const bookmarkPort = findPort(2)!;
  return [
    spotBookmark(1, 1001),
    spotBookmark(2, 1004),
    spotBookmark(3, 1007),
    spotBookmark(4, 1012),
    {
      ...spotBookmark(5, post.spotBoundaryId ?? 1001),
      type: 'post',
      postId: post.id,
      spotBoundaryId: null,
      latitude: post.latitude,
      longitude: post.longitude,
      title: post.spotName,
      address: post.address,
      locationType: null,
    },
    {
      ...spotBookmark(6, 1002),
      type: 'type1',
      spotBoundaryId: null,
      placeId: bookmarkPort.place_idx,
      latitude: bookmarkPort.lat,
      longitude: bookmarkPort.lng,
      title: bookmarkPort.place_name,
      address: bookmarkPort.addr,
      locationType: null,
    },
  ];
}

/** 세션 동안 유지되는 목업 상태 — 뮤테이션 결과가 이후 조회에 반영돼야 한다 */
export const db = {
  get posts(): MockPost[] {
    return postStore.list;
  },
  set posts(list: MockPost[]) {
    postStore.list = list;
  },
  comments: COMMENT_SEED.map((c) => ({ ...c })) as MockComment[],
  deletedCommentIds: new Set<number>(),
  claps: new Map<number, Set<number>>(),
  hiddenPosts: new Set<string>(),
  hiddenComments: new Set<string>(),
  follows: new Set<string>([`${DEMO_USER_ID}:3`]),
  exclusions: [
    { id: 1, userId: DEMO_USER_ID, excludedUserId: 9, createdAt: daysAgo(12) },
  ] as MockExclusion[],
  bookmarks: initialBookmarks(),
  preferences: new Map<number, MockUserPreference>([
    [
      DEMO_USER_ID,
      {
        id: 1,
        userId: DEMO_USER_ID,
        locationType: 'sea',
        styleName: '주말 이용자',
        keywords: ['방식 C', '에깅'],
        categoryIds: [11, 3, 16],
      },
    ],
  ]),
  readNotificationIds: new Set<number>(),
  seq: {
    post: 1000,
    comment: 10000,
    bookmark: 100,
    preference: 100,
    exclusion: 100,
    misc: 50000,
  },
};

export function nextId(key: keyof typeof db.seq): number {
  db.seq[key] += 1;
  return db.seq[key];
}

export function pairKey(a: number | null | undefined, b: number) {
  return `${a ?? 0}:${b}`;
}

export function excludedUserIds(viewerId: number | null): Set<number> {
  if (viewerId == null) return new Set();
  return new Set(
    db.exclusions
      .filter((e) => e.userId === viewerId)
      .map((e) => e.excludedUserId),
  );
}

export function clapCount(log: MockPost): number {
  return log.baseClapCount + (db.claps.get(log.id)?.size ?? 0);
}

export function isMyClap(logId: number, viewerId: number | null): boolean {
  if (viewerId == null) return false;
  return db.claps.get(logId)?.has(viewerId) ?? false;
}

export function visibleComments(
  postId: number,
  viewerId: number | null,
): MockComment[] {
  const excluded = excludedUserIds(viewerId);
  return db.comments.filter(
    (c) =>
      c.postId === postId &&
      !db.deletedCommentIds.has(c.id) &&
      !excluded.has(c.userId) &&
      !db.hiddenComments.has(pairKey(viewerId, c.id)),
  );
}
