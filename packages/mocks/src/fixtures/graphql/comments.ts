import { hoursAgo } from './common';
import { POST_SEED } from './posts';

export interface MockComment {
  id: number;
  postId: number;
  userId: number;
  comment: string;
  image: string | null;
  parentId: number | null;
  linkCommentId: number | null;
  linkUserId: number | null;
  isCommentPick: boolean;
  createdAt: string;
  updatedAt: string | null;
}

const TOP_TEXTS = [
  '와 사이즈 대박이네요! 축하드립니다!',
  '어떤 준비물 쓰셨는지 궁금합니다.',
  '저도 이번 주말에 가보려고요. 조건 정보 감사합니다!',
  '멋진 게시물이네요. 부럽습니다.',
  '사진만 봐도 설레네요. 다음엔 같이 가요~',
  '이 스팟 주차는 편한가요?',
];

const REPLY_TEXTS = [
  '감사합니다! 목줄 1.5호에 크릴 썼어요.',
  '네 주차장 넓어서 편했습니다.',
  '꼭 좋은 게시물 있으시길 바랍니다!',
];

function buildComments(): MockComment[] {
  const comments: MockComment[] = [];
  let nextId = 1;

  POST_SEED.forEach((log) => {
    const topCount = (log.id * 3) % 6;
    for (let k = 0; k < topCount; k += 1) {
      const top: MockComment = {
        id: nextId,
        postId: log.id,
        userId: 2 + ((log.id + k) % 7),
        comment: TOP_TEXTS[(log.id + k) % TOP_TEXTS.length],
        image: null,
        parentId: null,
        linkCommentId: null,
        linkUserId: null,
        isCommentPick: k === 0 && log.id % 4 === 1,
        createdAt: hoursAgo(log.id * 9 - k - 1),
        updatedAt: null,
      };
      if (top.userId === log.userId) top.userId = 1 + (top.userId % 8);
      comments.push(top);
      nextId += 1;

      if (k % 2 === 0) {
        comments.push({
          id: nextId,
          postId: log.id,
          userId: log.userId,
          comment: REPLY_TEXTS[(log.id + k) % REPLY_TEXTS.length],
          image: null,
          parentId: top.id,
          linkCommentId: top.id,
          linkUserId: top.userId,
          isCommentPick: false,
          createdAt: hoursAgo(Math.max(0, log.id * 9 - k - 1.5)),
          updatedAt: null,
        });
        nextId += 1;
      }
    }
  });

  return comments;
}

export const COMMENT_SEED: MockComment[] = buildComments();
