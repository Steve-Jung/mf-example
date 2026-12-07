interface LocationCardProps {
  pointName?: string | null;
  address?: string | null;
  gpsText?: string;
  onEdit?: () => void;
}

/**
 * 위치 카드 — 스팟명·주소 + GPS 좌표(스나이핑 확정 좌표) + 수정 버튼.
 * "정확한 GPS 좌표 사용" 토글 카드는 요구사항에 따라 구현하지 않음.
 * 수정 버튼 클릭 시 스나이핑 모드로 재진입(index.tsx handleLocationEdit).
 */
export default function LocationCard({ pointName, address, gpsText, onEdit }: LocationCardProps) {
  return (
    <section aria-label='이용 위치' className='px-[20px] py-[16px] bg-[#F5F7FA] rounded-[4px]'>
      <div className='flex items-center justify-between gap-x-[12px]'>
        <div className='flex-1 min-w-0 flex flex-col gap-y-[4px]'>
          <div className='flex items-center gap-x-[8px] min-w-0'>
            {pointName && <span className='text-[16px] font-semibold text-[#363636] truncate shrink-0'>{pointName}</span>}
            {pointName && address && <span className='w-px h-[14px] bg-[#E1E8F1] shrink-0' />}
            {address && <span className='text-[16px] font-semibold text-[#363636] truncate'>{address}</span>}
          </div>
          {gpsText && <span className='text-[13px] font-normal text-[#AAAAAA] truncate'>{gpsText}</span>}
        </div>
        <button
          type='button'
          onClick={onEdit}
          aria-label='위치 수정'
          className='shrink-0 h-[42px] px-[12px] rounded-[4px] bg-[#32008C] text-[14px] font-semibold text-white outline-none focus:outline-none focus-visible:outline-none'
        >
          수정
        </button>
      </div>
    </section>
  );
}
