import IcPen from '../../icons/IcPen';
import IcTrash from '../../icons/IcTrash';
import MenuRow from './MenuRow';

interface OwnPostMenuProps {
  onEdit: () => void;
  onDelete: () => void;
  /** 검수 완료 — 흐리게 표시만 하고 클릭은 그대로 살려 사유 토스트를 띄운다(PostMenu가 가드) */
  isAuditLocked?: boolean;
}

/** 내 게시물 더보기 메뉴 — 수정하기 / 삭제하기 */
const OwnPostMenu = ({
  onEdit,
  onDelete,
  isAuditLocked,
}: OwnPostMenuProps) => {
  return (
    <div
      className="px-[24px]"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      <div className="rounded-[4px]">
        <MenuRow
          icon={<IcPen fill="#1A1A1A" width={22} height={22} />}
          label="수정하기"
          onClick={onEdit}
          muted={isAuditLocked}
        />
        <MenuRow
          icon={<IcTrash />}
          label="삭제하기"
          labelClassName="text-[#F0262A]"
          onClick={onDelete}
          showDivider={false}
          muted={isAuditLocked}
        />
      </div>
    </div>
  );
};

export default OwnPostMenu;
