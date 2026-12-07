import { format } from 'date-fns';
import { getYear } from 'date-fns';
import { convertImageUrl } from '@/utils/imageUtils';
import type { PlaceReportItem } from '../types';

interface PlaceReportCardProps {
  item: PlaceReportItem;
  onSelect: () => void;
}

// 올해 게시물은 연도를 빼야 한 줄에 상품명과 함께 들어간다
function formatReportDate(raw: string): string {
  if (!raw) return '';
  try {
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return '';
    if (getYear(date) === getYear(new Date())) return format(date, 'M월 d일');
    return format(date, 'yy년 M월 d일');
  } catch {
    return '';
  }
}

export default function PlaceReportCard({
  item,
  onSelect,
}: PlaceReportCardProps) {
  const species = item.category_name.join(' ∙ ');
  const title = item.title || species;
  const dateLabel = formatReportDate(item.report_dt);
  const thumb = item.main_file?.path;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-4 px-6 py-4 text-left"
    >
      <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[4px] bg-[#E7E7E7]">
        {thumb && (
          <img
            src={convertImageUrl(thumb, 300) ?? thumb}
            alt={title || '게시물 사진'}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-[15px] font-semibold leading-[18px] text-[#363636]">
          {title}
        </span>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-medium leading-[16px] text-[#767676]">
              {item.name}
            </span>
            {item.name && dateLabel && (
              <span className="h-[10px] w-px shrink-0 bg-[#E7E7EC]" />
            )}
            {dateLabel && (
              <span className="shrink-0 text-[13px] font-medium leading-[16px] text-[#767676]">
                {dateLabel}
              </span>
            )}
          </div>

          {species && (
            <span className="truncate text-[13px] font-normal leading-[16px] text-[#767676]">
              {species}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
