import { useEffect } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { useOpenPolicyOverlay } from '@mf-project/ui';
import { useAuthStore } from '@mf-project/global-state';
import { authApi } from '@mf-project/auth';
import { useMyPageProfileSummary } from '@/hooks/useMyPageSummary';
import { MyProfileSection } from './MyProfileSection';
import { syncProfileToAuthStore } from './profile/useProfile';
import { MyPageMenuSection } from './MyPageMenuSection';
import { MyPageMenuRow } from './MyPageMenuRow';

function ContentDivider() {
  return <div className="h-px w-full bg-black/[0.02]" />;
}

interface MyPageContentProps {
  /** 오버레이 확장 트윈이 끝났는지 — 전역 스토어 갱신을 그때까지 미룬다 */
  entranceSettled?: boolean;
}

export function MyPageContent({ entranceSettled = true }: MyPageContentProps) {
  const navigate = useNavigate();
  const openPolicy = useOpenPolicyOverlay();
  const user = useAuthStore((s) => s.user);

  const { data: summary } = useMyPageProfileSummary();

  const nickName = summary?.userNickName ?? user?.nickName ?? '회원';
  const biography = summary?.userBiography ?? user?.biography ?? undefined;
  const profileImage =
    summary?.userProfileImage ?? user?.profileImage ?? undefined;

  // 하단 네비 아바타는 store만 보므로, 마이페이지를 열면 서버값으로 맞춰져야 한다.
  // 다만 확장 트윈 중에 쓰면 전역 구독자가 한꺼번에 리렌더돼 애니메이션이 끊긴다 —
  // 어차피 네비는 오버레이에 가려 보이지 않으므로 트윈이 끝난 뒤에 반영한다.
  useEffect(() => {
    if (!entranceSettled || !summary || !user) return;
    syncProfileToAuthStore({
      nickName: summary.userNickName,
      email: user.email,
      biography: summary.userBiography || null,
      profileImage: summary.userProfileImage || null,
    });
  }, [entranceSettled, summary, user]);

  const handleLogout = () => {
    authApi.logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <div className="px-[20px] flex flex-col gap-[16px]">
        <MyProfileSection
          profileImage={profileImage}
          nickName={nickName}
          biography={biography}
          onNicknameClick={() => navigate('/mypage/profile')}
        />
      </div>

      <ContentDivider />

      <MyPageMenuSection title="설정" titleGap={18}>
        <MyPageMenuRow label="약관 및 정보" onClick={() => openPolicy()} />
      </MyPageMenuSection>

      <ContentDivider />

      <MyPageMenuSection titleGap={18}>
        <MyPageMenuRow label="로그아웃" onClick={handleLogout} />
      </MyPageMenuSection>
    </>
  );
}
