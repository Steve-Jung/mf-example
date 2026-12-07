import { convertImageUrl } from '@mf-project/ui';
import { ChevronRight } from '@mf-project/ui';

interface MyProfileSectionProps {
  profileImage?: string;
  nickName: string;
  biography?: string;
  onNicknameClick: () => void;
}

export function MyProfileSection({
  profileImage,
  nickName,
  biography,
  onNicknameClick,
}: MyProfileSectionProps) {
  return (
    <div className="flex items-center gap-[16px] pr-[16px]">
      <div className="w-[62px] h-[62px] shrink-0 rounded-full overflow-hidden ring-1 ring-inset ring-black/[0.06]">
        {profileImage ? (
          <img
            src={convertImageUrl(profileImage, 100) ?? undefined}
            alt={nickName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[#F1F2F7] flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 27 27" fill="none">
              <circle
                cx="13.5"
                cy="9"
                r="4.5"
                stroke="#AAAAAA"
                strokeWidth="1.5"
              />
              <path
                d="M4.5 22.5C4.5 18.358 8.634 15 13.5 15C18.366 15 22.5 18.358 22.5 22.5"
                stroke="#AAAAAA"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-[6px]">
        <button
          type="button"
          onClick={onNicknameClick}
          className="flex items-center gap-[8px]"
        >
          <span className="text-[19px] leading-[22.67px] tracking-[-0.57px] font-bold text-[#363636]">
            {nickName}님
          </span>
          <ChevronRight color="#363636" />
        </button>
        <p className="text-[15px] leading-[17.9px] tracking-[-0.3px] font-medium text-[#767676]">
          {biography || '소개글을 작성해주세요.'}
        </p>
      </div>
    </div>
  );
}
