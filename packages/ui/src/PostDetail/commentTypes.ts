export interface PostComment {
  id: number;
  comment: string;
  createdAt: string;
  updatedAt: string | null;
  image: string | null;
  linkCommentId: number | null;
  linkUserId: number | null;
  parentId: number | null;
  isHidden: boolean;
  isDelete: boolean;
  isCommentPick: boolean;
  post: { id: number } | null;
  user: {
    id: number;
    nickName: string;
    profileImage: string | null;
    /** 작성자 탈퇴 여부 — 댓글 자체의 isDelete(삭제된 댓글)와 다른 값이다 */
    isDelete: boolean | null;
  };
  parent?: PostComment | null;
  nestedCommentsResult?: {
    displayTotal: number | null;
    offset: number;
    total: number;
    result: PostComment[];
  } | null;
}

export interface PostCommentsResult {
  postComments: {
    displayTotal: number | null;
    offset: number;
    total: number;
    result: PostComment[];
  };
}
