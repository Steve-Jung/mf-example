import { graphql } from 'msw';
import { HttpResponse } from 'msw';
import type { GraphQLQuery } from 'msw';
import type { GraphQLResponseBody } from 'msw';
import type { RequestHandler } from 'msw';
import { MOCK_GRAPHQL } from '../config';
import { asRecord } from '../fixtures/graphql/common';
import { pageOf } from '../fixtures/graphql/common';
import { toInt } from '../fixtures/graphql/common';
import { toStr } from '../fixtures/graphql/common';
import type { MockPost } from '../fixtures/graphql/posts';
import type { MockComment } from '../fixtures/graphql/comments';
import { POLICIES } from '../fixtures/graphql/content';
import { POLICY_CATEGORIES } from '../fixtures/graphql/content';
import { CATEGORY } from '../fixtures/graphql/category';
import { findCategory } from '../fixtures/graphql/category';
import { categoryDetail } from '../fixtures/graphql/category';
import { categorySummary } from '../fixtures/graphql/category';
import { bookmarkGql } from '../fixtures/graphql/serialize';
import { postGql } from '../fixtures/graphql/serialize';
import { commentGql } from '../fixtures/graphql/serialize';
import { userGql } from '../fixtures/graphql/serialize';
import { findSpot } from '../fixtures/graphql/spots';
import { db } from '../fixtures/graphql/state';
import { nextId } from '../fixtures/graphql/state';
import { pairKey } from '../fixtures/graphql/state';
import { visibleComments } from '../fixtures/graphql/state';
import type { MockBookmark } from '../fixtures/graphql/state';
import { DEMO_USER_ID } from '../fixtures/graphql/users';

const af = graphql.link(MOCK_GRAPHQL);

function ok(data: Record<string, unknown>) {
  return HttpResponse.json<GraphQLResponseBody<GraphQLQuery>>({ data });
}


function searchCategory(keyword: string) {
  const q = keyword.trim();
  return CATEGORY.filter(
    (category) => !q || category.title.includes(q) || category.nameAlias.includes(q),
  );
}

function bookmarksOf(where: Record<string, unknown>) {
  const userId = toInt(where.userId);
  const type = toStr(where.type);
  return db.bookmarks
    .filter((b) => userId == null || b.userId === userId)
    .filter((b) => !type || b.type === type)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function createBookmark(input: Record<string, unknown>): MockBookmark {
  const bookmark: MockBookmark = {
    id: nextId('bookmark'),
    userId: toInt(input.userId) ?? DEMO_USER_ID,
    type: toStr(input.type) ?? 'ad-hoc',
    postId: toInt(input.postId),
    spotBoundaryId: toInt(input.spotBoundaryId),
    placeId: toInt(input.placeId),
    liveId: toInt(input.liveId),
    storeId: toInt(input.storeId),
    partnerProductId: toInt(input.partnerProductId),
    latitude: toInt(input.latitude) ?? 0,
    longitude: toInt(input.longitude) ?? 0,
    title: toStr(input.title),
    address: toStr(input.address),
    locationType: toStr(input.locationType),
    createdAt: new Date().toISOString(),
  };
  if (bookmark.type === 'point' && bookmark.spotBoundaryId != null) {
    const spot = findSpot(bookmark.spotBoundaryId);
    bookmark.locationType ??= spot?.locationType ?? null;
    bookmark.title ??= spot?.name ?? null;
    bookmark.address ??= spot?.address ?? null;
  }
  const duplicate = db.bookmarks.find(
    (b) =>
      b.userId === bookmark.userId &&
      b.type === bookmark.type &&
      b.postId === bookmark.postId &&
      b.spotBoundaryId === bookmark.spotBoundaryId &&
      b.placeId === bookmark.placeId &&
      b.liveId === bookmark.liveId &&
      b.storeId === bookmark.storeId,
  );
  if (duplicate) return duplicate;
  db.bookmarks.push(bookmark);
  return bookmark;
}

function deleteBookmark(vars: Record<string, unknown>): boolean {
  const userId = toInt(vars.userId);
  const id = toInt(vars.id);
  const postId = toInt(vars.postId);
  const spotId = toInt(vars.spotBoundaryId);
  const partnerProductId = toInt(vars.partnerProductId);
  const before = db.bookmarks.length;
  db.bookmarks = db.bookmarks.filter((b) => {
    if (userId != null && b.userId !== userId) return true;
    if (id != null) return b.id !== id;
    if (postId != null) return b.postId !== postId;
    if (spotId != null) return b.spotBoundaryId !== spotId;
    if (partnerProductId != null) return b.partnerProductId !== partnerProductId;
    return true;
  });
  return db.bookmarks.length !== before;
}

const POST_EDITABLE_FIELDS = [
  'note', 'mainImage', 'images', 'categorySize', 'categoryWeight', 'categoryCount', 'address',
  'seaName', 'seaNameDetail', 'spotName', 'spotNameDetail',
  'spotBoundaryId', 'latitude', 'longitude', 'hashtags', 'locationType',
  'locationDetail', 'locationEtc', 'catchMethodType', 'catchMethodDetail',
  'catchMethodEtc', 'catchDate', 'liveBaitKind', 'liveBaitKindEtc', 'liveBaitType',
  'liveBaitTypeEtc', 'pasteBait', 'pasteBaitEtc', 'lureKind', 'lureType',
  'lureTypeEtc', 'lureColor', 'lureKindEtc', 'etcBait', 'isCleaning',
  'mapCaptureImage', 'categoryId',
] as const;

function applyPostInput(log: MockPost, input: Record<string, unknown>) {
  const target = log as unknown as Record<string, unknown>;
  POST_EDITABLE_FIELDS.forEach((key) => {
    if (input[key] !== undefined) target[key] = input[key];
  });
  if (input.baitType === '옵션 A' && input.baitDetail && !input.lureKind) {
    log.lureKind = toStr(input.baitDetail);
  }
  if (Array.isArray(input.images) && input.mainImage === undefined) {
    log.mainImage = toStr(input.images[0]) ?? log.mainImage;
  }
  if (log.mainImage && log.images.length === 0) log.images = [log.mainImage];
  log.updatedAt = new Date().toISOString();
}

function createPost(input: Record<string, unknown>): MockPost {
  const spot = findSpot(toInt(input.spotBoundaryId));
  const now = new Date().toISOString();
  const template = db.posts[0];
  const log: MockPost = {
    ...template,
    id: nextId('post'),
    userId: toInt(input.userId) ?? DEMO_USER_ID,
    categoryId: null,
    spotBoundaryId: spot?.id ?? null,
    note: null,
    mainImage: null,
    images: [],
    categorySize: null,
    categoryWeight: null,
    categoryCount: null,
    address: spot?.address ?? null,
    smallAddress: spot?.smallAddress ?? toStr(input.address),
    seaName: spot?.seaName ?? null,
    seaNameDetail: spot?.seaNameDetail ?? null,
    spotName: spot?.name ?? null,
    spotNameDetail: spot?.nameDetail ?? null,
    latitude: spot?.latitude ?? 35.1,
    longitude: spot?.longitude ?? 129.0,
    hashtags: [],
    honeyTipType: null,
    honeyTipDetail: null,
    honeyTipImages: [],
    locationType: spot && spot.locationType !== 'sea' ? '민물' : '바다',
    catchMethodType: null,
    catchMethodDetail: null,
    liveBaitKind: null,
    liveBaitType: null,
    pasteBait: null,
    lureKind: null,
    lureType: null,
    lureColor: null,
    isWeeklyBest: false,
    isHallOfFame: false,
    isPick2: false,
    type1Name: null,
    type1Id: null,
    placeName: null,
    placeId: null,
    partnerProductId: null,
    catchDate: now,
    createdAt: now,
    updatedAt: now,
    auditStatus: 'standby',
    accuseCount: 0,
    baseClapCount: 0,
  };
  applyPostInput(log, input);
  db.posts.unshift(log);
  return log;
}

function createComment(input: Record<string, unknown>): MockComment {
  const parentId = toInt(input.parentId);
  const parent =
    parentId != null ? db.comments.find((c) => c.id === parentId) : undefined;
  const comment: MockComment = {
    id: nextId('comment'),
    postId: toInt(input.postId) ?? parent?.postId ?? 0,
    userId: toInt(input.userId) ?? DEMO_USER_ID,
    comment: toStr(input.comment) ?? '',
    image: toStr(input.image),
    parentId: parent ? (parent.parentId ?? parent.id) : null,
    linkCommentId: toInt(input.linkCommentId) ?? parent?.id ?? null,
    linkUserId: toInt(input.linkUserId) ?? parent?.userId ?? null,
    isCommentPick: false,
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };
  db.comments.push(comment);
  return comment;
}


const postMetaHandler = af.query('postRecordMeta', ({ variables }) => {
  const id = toInt(variables.id);
  const log = db.posts.find((l) => l.id === id);
  return ok({ post: log ? postGql(log, null) : null });
});

export const graphqlHandlers: RequestHandler[] = [
  // 게시물 목록·상세



  af.query('post', ({ variables }) => {
    const id = toInt(variables.id);
    const log = db.posts.find((l) => l.id === id);
    return ok({ post: log ? postGql(log, toInt(variables.userId)) : null });
  }),

  postMetaHandler,

  af.mutation('CreatePost', ({ variables }) => {
    const log = createPost(asRecord(variables.createPostInput));
    return ok({ createPost: { __typename: 'Post', id: log.id } });
  }),

  af.mutation('UpdatePost', ({ variables }) => {
    const id = toInt(variables.updatePostId);
    const log = db.posts.find((l) => l.id === id);
    if (log) applyPostInput(log, asRecord(variables.updatePostInput));
    return ok({ updatePost: { __typename: 'Post', id } });
  }),

  af.mutation('DeletePost', ({ variables }) => {
    const id = toInt(variables.deletePostId);
    const before = db.posts.length;
    db.posts = db.posts.filter((l) => l.id !== id);
    db.bookmarks = db.bookmarks.filter((b) => b.postId !== id);
    return ok({ deletePost: db.posts.length !== before });
  }),

  af.mutation('CreatePostAccuse', ({ variables }) => {
    const log = db.posts.find((l) => l.id === toInt(variables.postId));
    if (log) log.accuseCount += 1;
    return ok({ createPostAccuse: { __typename: 'PostAccuse', id: nextId('misc') } });
  }),

  af.mutation('CreatePostHiding', ({ variables }) => {
    const postId = toInt(variables.postId) ?? 0;
    db.hiddenPosts.add(pairKey(toInt(variables.userId), postId));
    return ok({ createPostHiding: { __typename: 'PostHiding', id: nextId('misc') } });
  }),

  // 응원
  af.mutation('CreatePostClap', ({ variables }) => {
    const input = asRecord(variables.createPostClapInput);
    const postId = toInt(input.postId) ?? 0;
    const userId = toInt(input.userId) ?? DEMO_USER_ID;
    const set = db.claps.get(postId) ?? new Set<number>();
    set.add(userId);
    db.claps.set(postId, set);
    return ok({ createPostClap: { __typename: 'PostClap', id: nextId('misc') } });
  }),

  af.mutation('DeletePostClap', ({ variables }) => {
    const input = asRecord(variables.deletePostClapInput);
    const postId = toInt(input.postId) ?? 0;
    const removed =
      db.claps.get(postId)?.delete(toInt(input.userId) ?? DEMO_USER_ID) ?? false;
    return ok({ deletePostClap: removed || db.claps.has(postId) });
  }),

  // 댓글
  af.query('PostComments', ({ variables }) => {
    const where = asRecord(variables.where);
    const nested = asRecord(variables.nestedCommentOption);
    const postId = toInt(where.postId) ?? 0;
    const viewerId = toInt(where.userId);
    const all = visibleComments(postId, viewerId);
    const tops = all
      .filter((c) => c.parentId == null)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const page = pageOf(tops, toInt(variables.offset), toInt(variables.limit));
    return ok({
      postComments: {
        __typename: 'PostCommentsResult',
        displayTotal: all.length,
        offset: page.offset,
        total: page.total,
        result: page.result.map((c) =>
          commentGql(c, viewerId, toInt(nested.offset) ?? 0, toInt(nested.limit)),
        ),
      },
    });
  }),

  af.query('PostComment', ({ variables }) => {
    const id = toInt(variables.postCommentId);
    const comment = db.comments.find(
      (c) => c.id === id && !db.deletedCommentIds.has(c.id),
    );
    return ok({ postComment: comment ? commentGql(comment, null, 0, null) : null });
  }),

  af.mutation('CreatePostComment', ({ variables }) => {
    const comment = createComment(asRecord(variables.createPostCommentInput));
    const full = commentGql(comment, comment.userId);
    return ok({ createPostComment: { ...full, nestedCommentsResult: null } });
  }),

  af.mutation('UpdatePostComment', ({ variables }) => {
    const input = asRecord(variables.updatePostCommentInput);
    const comment = db.comments.find(
      (c) => c.id === toInt(input.postCommentId ?? input.id),
    );
    if (comment) {
      comment.comment = toStr(input.comment) ?? comment.comment;
      if (input.image !== undefined) comment.image = toStr(input.image);
      comment.updatedAt = new Date().toISOString();
    }
    return ok({ updatePostComment: comment != null });
  }),

  af.mutation('DeletePostComment', ({ variables }) => {
    const id = toInt(variables.deletePostCommentId);
    const exists = db.comments.some((c) => c.id === id);
    if (id != null && exists) db.deletedCommentIds.add(id);
    return ok({ deletePostComment: exists });
  }),

  af.mutation('CreatePostCommentAccuse', () =>
    ok({ createPostCommentAccuse: { __typename: 'PostCommentAccuse', id: nextId('misc') } }),
  ),

  af.mutation('CreatePostCommentHiding', ({ variables }) => {
    const commentId = toInt(variables.postCommentId) ?? 0;
    db.hiddenComments.add(pairKey(toInt(variables.userId), commentId));
    return ok({ createPostCommentHiding: { __typename: 'PostCommentHiding', id: nextId('misc') } });
  }),

  // 팔로우·차단
  af.mutation('UserFollow', ({ variables }) => {
    const target = toInt(variables.followingUserId) ?? 0;
    db.follows.add(pairKey(toInt(variables.userId), target));
    return ok({ follow: { __typename: 'UserFollow', id: nextId('misc') } });
  }),

  af.mutation('UserUnfollow', ({ variables }) => {
    const target = toInt(variables.followingUserId) ?? 0;
    db.follows.delete(pairKey(toInt(variables.userId), target));
    return ok({ unfollow: true });
  }),

  af.mutation('CreateUserExclusion', ({ variables }) => {
    const userId = toInt(variables.userId) ?? DEMO_USER_ID;
    const excludedUserId = toInt(variables.excludedUserId) ?? 0;
    const existing = db.exclusions.find(
      (e) => e.userId === userId && e.excludedUserId === excludedUserId,
    );
    const exclusion = existing ?? {
      id: nextId('exclusion'),
      userId,
      excludedUserId,
      createdAt: new Date().toISOString(),
    };
    if (!existing) db.exclusions.push(exclusion);
    return ok({ createUserExclusion: { __typename: 'UserExclusion', id: exclusion.id } });
  }),

  af.mutation('DeleteUserExclusion', ({ variables }) => {
    const userId = toInt(variables.userId);
    const excludedUserId = toInt(variables.excludedUserId);
    const before = db.exclusions.length;
    db.exclusions = db.exclusions.filter(
      (e) => !(e.userId === userId && e.excludedUserId === excludedUserId),
    );
    return ok({ deleteUserExclusion: db.exclusions.length !== before });
  }),

  af.query('UserExclusionCount', ({ variables }) => {
    const userId = toInt(variables.userId);
    const total = db.exclusions.filter((e) => e.userId === userId).length;
    return ok({
      userExclusions: { __typename: 'UserExclusionsResult', total, offset: 0, result: [] },
    });
  }),

  af.query('UserExclusions', ({ variables }) => {
    const userId = toInt(variables.userId);
    const list = db.exclusions
      .filter((e) => e.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const page = pageOf(list, toInt(variables.offset), toInt(variables.limit));
    return ok({
      userExclusions: {
        __typename: 'UserExclusionsResult',
        total: page.total,
        offset: page.offset,
        result: page.result.map((e) => ({
          __typename: 'UserExclusion',
          id: e.id,
          createdAt: e.createdAt,
          excludedUserId: e.excludedUserId,
          excludedUser: userGql(e.excludedUserId, userId),
        })),
      },
    });
  }),

  // 즐겨찾기
  af.query('MapBookmarks', ({ variables }) => {
    const list = bookmarksOf(asRecord(variables.where));
    const page = pageOf(list, toInt(variables.offset), toInt(variables.limit));
    return ok({
      mapBookmarks: {
        __typename: 'MapBookmarksResult',
        total: page.total,
        offset: page.offset,
        result: page.result.map(bookmarkGql),
      },
    });
  }),

  af.mutation('MapBookmarkCreate', ({ variables }) => {
    const bookmark = createBookmark(asRecord(variables.createInput));
    return ok({ mapBookmarkCreate: { __typename: 'MapBookmark', id: bookmark.id } });
  }),

  af.mutation('MapBookmarkDelete', ({ variables }) =>
    ok({ mapBookmarkDelete: deleteBookmark(variables) }),
  ),

  // 관심 지역 일괄 동기화 — alias c0..cN 생성, d0..dN 해제

  // 카테고리
  af.query('searchCategoryByMapFilter', () => {
    const toFilter = (category: (typeof CATEGORY)[number], type: string) => ({
      ...categorySummary(category),
      type,
    });
    return ok({
      season: CATEGORY.filter((f) => f.inSeason).map((f) => toFilter(f, 'season-all')),
      sea: CATEGORY.filter((f) => f.locationType === 'sea').map((f) => toFilter(f, 'sea')),
      freshwater: CATEGORY.filter((f) => f.locationType === 'fresh-water').map((f) =>
        toFilter(f, 'freshwater'),
      ),
    });
  }),

  af.query('searchCategory', ({ variables }) => {
    const list = searchCategory(toStr(variables.keyword) ?? '');
    const page = pageOf(list, toInt(variables.offset), toInt(variables.limit));
    return ok({
      searchCategory: {
        __typename: 'SearchCategoryResult',
        total: page.total,
        offset: page.offset,
        result: page.result.map(categorySummary),
      },
    });
  }),

  af.query('availableCategory', ({ variables }) => {
    const address = toStr(variables.address) ?? '';
    const seaName = toStr(variables.seaName);
    const isFresh = !seaName && /(강|호|저수지|댐|천)/.test(address);
    const list = CATEGORY.filter((f) =>
      isFresh ? f.locationType === 'fresh-water' : f.locationType === 'sea',
    );
    return ok({
      availableCategory: {
        __typename: 'AvailableCategoryResult',
        total: list.length,
        result: list.map(categorySummary),
      },
    });
  }),

  af.query('CategoryDetail', ({ variables }) => {
    const category = findCategory(toInt(variables.id));
    return ok({ category: category ? categoryDetail(category) : null });
  }),


  // 수위



  // 관심상품



  // 공지·약관·FAQ


  af.query('policyCategories', () =>
    ok({ policyCategories: POLICY_CATEGORIES }),
  ),

  af.query('policiesByCategory', ({ variables }) => {
    const code = toStr(variables.policyCategoryCode);
    const list = POLICIES.filter((p) => !code || p.categoryCode === code);
    const page = pageOf(list, toInt(variables.offset), toInt(variables.limit));
    const category = POLICY_CATEGORIES.find((c) => c.code === code);
    return ok({
      policiesByCategory: {
        total: page.total,
        offset: page.offset,
        categoryName: category?.name ?? '약관',
        result: page.result.map(({ id, title, enforcementDate }) => ({
          id,
          title,
          enforcementDate,
        })),
      },
    });
  }),

  af.query('policy', ({ variables }) => {
    const policy = POLICIES.find((p) => p.id === toInt(variables.policyId));
    return ok({
      policy: policy
        ? {
            id: policy.id,
            title: policy.title,
            content: policy.content,
            enforcementDate: policy.enforcementDate,
          }
        : null,
    });
  }),



  // 알림





  // 미정의 오퍼레이션이 실서버로 새지 않게 막는다
  af.operation(({ operationName }) =>
    HttpResponse.json<GraphQLResponseBody<GraphQLQuery>>({
      data: null,
      errors: [
        {
          message: `[mock] GraphQL operation "${operationName ?? '(anonymous)'}" is not mocked`,
          extensions: { code: 'MOCK_NOT_IMPLEMENTED' },
        },
      ],
    }),
  ),
];
