import { useCallback } from 'react';
import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { IcCheer } from '../icons/IcCheer';
import { IcCommentCount } from '../icons/IcCommentCount';
import usePostClap from './hooks/usePostClap';

interface DetailReactionRowProps {
  postId: number;
  isMyClap: boolean;
  clapCount: number;
  commentCount: number;
  onOpenComments: () => void;
}

/** 응원한 상태를 나타내는 색 */
const CLAP_ON_COLOR = '#6433DF';
const IDLE_COLOR = '#363636';
/** 댓글은 켜지는 상태가 아니라 눌린 표시만 필요해 옅은 회색으로 한 번 깜박인다 */
const BLINK_COLOR = '#AAAAAA';
/** 색이 옅어진 채 머무는 시간 — 전환(130ms)까지 더해 한 번 깜박이는 정도로 짧게 */
const BLINK_MS = 170;

/**
 * 게시물 상세의 응원·댓글 행 — 목록 카드(PostListCard)의 function 행과 같은 형식.
 * 응원은 낙관적 업데이트라 목록과 같은 캐시 엔트리를 고쳐 두 화면이 함께 갱신된다.
 */
export function DetailReactionRow({
  postId,
  isMyClap,
  clapCount,
  commentCount,
  onOpenComments,
}: DetailReactionRowProps) {
  const { toggle } = usePostClap();

  // 댓글은 켜고 끄는 상태가 없어, 눌린 걸 알리려면 색이 잠깐 옅어졌다 돌아와야 한다
  const [commentBlink, setCommentBlink] = useState(false);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    };
  }, []);
  const blinkComment = useCallback(() => {
    if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
    setCommentBlink(true);
    blinkTimerRef.current = setTimeout(() => setCommentBlink(false), BLINK_MS);
  }, []);

  return (
    <div className="mt-[36px] flex items-center gap-[14px] px-[20px]">
      <button
        type="button"
        aria-label={isMyClap ? '응원 취소' : '응원하기'}
        aria-pressed={isMyClap}
        onClick={() => toggle({ postId, isMyClap, clapCount })}
        className="flex items-center gap-[4px]"
      >
        <IcCheer
          width={26}
          height={26}
          color={isMyClap ? CLAP_ON_COLOR : IDLE_COLOR}
        />
        <span
          className={`text-[13.5px] font-semibold leading-[16.1px] tabular-nums transition-colors duration-[180ms] ease-out ${
            isMyClap ? 'text-[#6433DF]' : 'text-[#363636]'
          }`}
        >
          {clapCount}
        </span>
      </button>
      <button
        type="button"
        aria-label="댓글 보기"
        onClick={() => {
          blinkComment();
          onOpenComments();
        }}
        className="flex items-center gap-[4px]"
      >
        <IcCommentCount
          width={26}
          height={26}
          color={commentBlink ? BLINK_COLOR : IDLE_COLOR}
        />
        <span
          className={`text-[13.5px] font-semibold leading-[16.1px] tabular-nums transition-colors duration-[130ms] ease-out ${
            commentBlink ? 'text-[#AAAAAA]' : 'text-[#363636]'
          }`}
        >
          {commentCount}
        </span>
      </button>
    </div>
  );
}

export default DetailReactionRow;
