export interface FollowToggleButtonProps {
  /** true면 "팔로잉"(회색), false면 "팔로우"(보라) */
  isFollowing: boolean;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * 팔로우/팔로잉 토글 버튼 — 시안상 두 개로 보이지만 한 버튼의 두 상태다.
 * 상태·API 로직은 갖지 않는 프레젠테이션 컴포넌트.
 */
export const FollowToggleButton = ({
  isFollowing,
  onClick,
  disabled = false,
  className = '',
}: FollowToggleButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isFollowing}
      className={`shrink-0 inline-flex items-center justify-center rounded-[2px] px-[8px] py-[4px] text-[11.5px] font-semibold leading-[14px] transition-colors disabled:opacity-60 ${
        isFollowing
          ? 'bg-[#F3F3F3] text-[#919191]'
          : 'bg-[#32008C] text-[#FFFFFF]'
      } ${className}`}
    >
      {isFollowing ? '팔로잉' : '팔로우'}
    </button>
  );
};

export default FollowToggleButton;
