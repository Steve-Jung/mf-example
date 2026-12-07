import { pageOf } from './common';
import type { MockPost } from './posts';
import type { MockComment } from './comments';
import { categoryDetail } from './category';
import { findCategory } from './category';
import { clapCount } from './state';
import { db } from './state';
import { isMyClap } from './state';
import { pairKey } from './state';
import { visibleComments } from './state';
import type { MockBookmark } from './state';
import { findUser } from './users';

export function userGql(userId: number, viewerId: number | null) {
  const user = findUser(userId);
  return {
    __typename: 'User',
    id: user.id,
    nickName: user.nickName,
    profileImage: user.profileImage,
    isDelete: user.isDelete,
    biography: user.biography,
    createdAt: user.createdAt,
    isMyFollowing:
      viewerId != null && db.follows.has(pairKey(viewerId, user.id)),
  };
}

export function postGql(log: MockPost, viewerId: number | null) {
  const category = findCategory(log.categoryId);
  const comments = visibleComments(log.id, viewerId);
  const { baseClapCount: _base, weather, userId, categoryId: _fid, ...fields } = log;
  return {
    __typename: 'Post',
    ...fields,
    title: category?.title ?? null,
    categoryName: category?.title ?? null,
    geohash: null,
    isMyClap: isMyClap(log.id, viewerId),
    clapsCount: clapCount(log),
    postClapsResult: {
      __typename: 'PostClapsResult',
      total: clapCount(log),
    },
    postCommentsResult: {
      __typename: 'PostCommentsResult',
      displayTotal: comments.length,
    },
    isMyMapBookmark:
      viewerId != null &&
      db.bookmarks.some(
        (b) =>
          b.userId === viewerId &&
          b.type === 'post' &&
          b.postId === log.id,
      ),
    hasVoteResult: false,
    weatherShot: {
      __typename: 'WeatherShot',
      id: log.id,
      lat: log.latitude,
      lon: log.longitude,
      weatherDate: log.catchDate,
      weather,
    },
    user: userGql(userId, viewerId),
    category: category ? categoryDetail(category) : null,
  };
}

function commentBase(comment: MockComment, viewerId: number | null) {
  return {
    __typename: 'PostComment',
    id: comment.id,
    comment: comment.comment,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    image: comment.image,
    linkCommentId: comment.linkCommentId,
    linkUserId: comment.linkUserId,
    parentId: comment.parentId,
    isHidden: false,
    isDelete: false,
    isCommentPick: comment.isCommentPick,
    post: { __typename: 'Post', id: comment.postId },
    user: userGql(comment.userId, viewerId),
  };
}

export function commentGql(
  comment: MockComment,
  viewerId: number | null,
  nestedOffset = 0,
  nestedLimit: number | null = 3,
) {
  const all = visibleComments(comment.postId, viewerId);
  const parent =
    comment.parentId != null
      ? all.find((c) => c.id === comment.parentId) ?? null
      : null;
  const replies = all
    .filter((c) => c.parentId === comment.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const page = pageOf(replies, nestedOffset, nestedLimit);
  return {
    ...commentBase(comment, viewerId),
    parent: parent
      ? { ...commentBase(parent, viewerId), parent: null, nestedCommentsResult: null }
      : null,
    nestedCommentsResult: {
      __typename: 'PostCommentsResult',
      displayTotal: replies.length,
      offset: page.offset,
      total: page.total,
      result: page.result.map((reply) => ({
        ...commentBase(reply, viewerId),
        parent: { ...commentBase(comment, viewerId), parent: null, nestedCommentsResult: null },
        nestedCommentsResult: null,
      })),
    },
  };
}

export function bookmarkGql(bookmark: MockBookmark) {
  return { __typename: 'MapBookmark', ...bookmark };
}
