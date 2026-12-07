export interface AccuseReason {
  id: string;
  label: string;
  /** createPostAccuse의 note로 그대로 전송되는 설명문 */
  description: string;
}

/** 게시물 신고 사유 — varuda(레거시) accuse-list.tsx 이식. 별도 코드값 없이 description을 그대로 note에 전송한다. */
export const ACCUSE_REASONS: AccuseReason[] = [
  {
    id: 'wrong-species',
    label: '다른 카테고리이에요.',
    description: '사진의 카테고리와 등록된 카테고리가 다른 경우',
  },
  {
    id: 'unidentifiable',
    label: '카테고리 판별이 불가해요.',
    description:
      '너무 어둡거나 이미지 흔들림, 많은 카테고리가 보여 카테고리 판별이 불가한 경우',
  },
  {
    id: 'duplicate-category',
    label: '여러명이 동일 어체로 등록해요.',
    description:
      '동일한 어체를 여러명이 활용해 기록하는 등 부정한 기록이 의심되는 경우',
  },
  {
    id: 'ethics',
    label: '비방, 혐오 등 윤리에 어긋난 내용이 있어요.',
    description: '욕설, 비방, 혐오, 선정적 내용, 불법행위 등이 포함된 경우',
  },
  {
    id: 'spam',
    label: '반복게시, 광고 등 커뮤니티를 방해하고 있어요.',
    description:
      '동일한 게시물의 반복 게시, 광고성 기록, 개인정보 공개 등을 하는 경우',
  },
];

/** 댓글 신고 사유 — 카테고리 관련 2건은 댓글에 해당하지 않아 제외한다. */
export const COMMENT_ACCUSE_REASONS: AccuseReason[] = ACCUSE_REASONS.filter(
  (reason) => reason.id !== 'wrong-species' && reason.id !== 'unidentifiable',
);
