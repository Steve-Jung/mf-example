import IcRoute from '@/components/icon/IcRoute';

interface SheetNaviButtonProps {
  onClick: () => void;
}

// 시트 컴포넌트는 URL·스토어를 모르는 순수 UI라 트리거는 호스트가 onClick으로 넘겨야 한다.
export default function SheetNaviButton({ onClick }: SheetNaviButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-[4px] bg-white px-2"
      style={{ width: '50px', height: '60px' }}
      aria-label="길안내"
    >
      <IcRoute width={24} height={24} />
      <span className="whitespace-nowrap text-[13px] font-medium leading-none text-[#555555]">
        길안내
      </span>
    </button>
  );
}
