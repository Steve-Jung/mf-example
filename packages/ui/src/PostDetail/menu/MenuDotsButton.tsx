import IcDotsHorizontal from '../../icons/IcDotsHorizontal';

interface MenuDotsButtonProps {
  onClick: () => void;
}

/** 게시물 상세 헤더의 "..." 더보기 버튼 — 내/타인 게시물 메뉴(PostMenu)를 연다 */
const MenuDotsButton = ({ onClick }: MenuDotsButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="더보기"
      className="flex items-center justify-center w-[24px] h-[24px] shrink-0"
    >
      <IcDotsHorizontal />
    </button>
  );
};

export default MenuDotsButton;
