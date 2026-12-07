import IcBan from '../../icons/IcBan';
import IcHide from '../../icons/IcHide';
import IcReport from '../../icons/IcReport';
import MenuRow from './MenuRow';

interface OtherPostMenuProps {
  onAccuse: () => void;
  onHide: () => void;
  onBlock: () => void;
  /** 탈퇴 회원이면 차단할 대상이 없어 흐리게 표시하고 클릭 시 사유만 알린다 */
  isDeletedUser?: boolean;
}

/** 타인 게시물 더보기 메뉴 — 신고하기 / 게시글 숨기기 / 사용자 차단 */
const OtherPostMenu = ({
  onAccuse,
  onHide,
  onBlock,
  isDeletedUser = false,
}: OtherPostMenuProps) => {
  return (
    <div
      className="px-[24px]"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      <div className="rounded-[4px]">
        <MenuRow icon={<IcReport />} label="신고하기" onClick={onAccuse} />
        <MenuRow icon={<IcHide />} label="게시글 숨기기" onClick={onHide} />
        <MenuRow
          icon={<IcBan />}
          label="사용자 차단"
          onClick={onBlock}
          muted={isDeletedUser}
          showDivider={false}
        />
      </div>
    </div>
  );
};

export default OtherPostMenu;
