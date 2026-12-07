import { useNavigate } from '@modern-js/runtime/router';
import { useAuthStore } from '@mf-project/global-state';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { ProfileAvatarField } from './ProfileAvatarField';
import { ProfileInfoRow } from './ProfileInfoRow';
import { AccountLinkSection } from './AccountLinkSection';
import { useAuthProfile } from './useProfile';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();
  const user = useAuthStore((s) => s.user);

  // 응답 전에는 store 값으로 폴백해야 화면이 비지 않는다
  const nickName = profile?.nickName ?? user?.nickName ?? '';
  const email = profile?.email ?? user?.email ?? '';
  const biography = profile?.biography ?? user?.biography ?? '';
  const profileImage = profile?.profileImage ?? user?.profileImage ?? '';

  return (
    <div className="h-full flex flex-col bg-[#FFFFFF]">
      <MyPageSubPageHeader title="정보수정" />
      <div className="flex-1 overflow-y-auto pb-safe-bottom">
        <div className="flex flex-col gap-[40px] pt-[16px]">
          <ProfileAvatarField profileImage={profileImage} />

          <div className="px-[24px] flex flex-col gap-[28px]">
            <ProfileInfoRow
              label="이름"
              value={nickName}
              onClick={() => navigate('/mypage/profile/nickname')}
            />

            <ProfileInfoRow
              label="이메일"
              labelSuffix="(안내 수신)"
              value={email || '등록하기'}
              onClick={() => navigate('/mypage/profile/email')}
            />

            <div className="flex flex-col gap-[12px]">
              <ProfileInfoRow
                label="한 줄 소개"
                value={biography ? '수정하기' : '등록하기'}
                onClick={() => navigate('/mypage/profile/introduction')}
              />
              <p
                className={`h-[46px] flex items-center border-b border-[#8589A0]/[0.12] text-[15px] leading-[18px] font-medium ${
                  biography ? 'text-[#363636]' : 'text-[#AAAAAA]'
                }`}
              >
                {biography || '등록된 한 줄 소개가 없습니다.'}
              </p>
            </div>
          </div>

          <AccountLinkSection />

          <div className="px-[20px]">
            <button
              type="button"
              onClick={() => navigate('/mypage/withdraw')}
              className="w-full h-[48px] rounded-[4px] bg-[#E8EAEF] px-[20px] text-[15px] leading-[18px] font-semibold text-[#363636]"
            >
              회원탈퇴
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
