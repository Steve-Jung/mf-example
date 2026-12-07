import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { useDeviceStore } from '@mf-project/global-state';
import { showToast } from '@mf-project/ui';
import { AccountLinkRow } from './AccountLinkRow';
import { UnlinkConfirmModal } from './UnlinkConfirmModal';
import { SocialLinkingDim } from './SocialLinkingDim';
import { IcThumbApple } from './AccountLinkIcons';
import { IcThumbKakao } from './AccountLinkIcons';
// 네이버 로그인 미사용 — 연동 재개 시 주석 해제
// import { IcThumbNaver } from './AccountLinkIcons';
import { IcThumbPhone } from './AccountLinkIcons';
import { findSocialLogin } from './useAccountLink';
import { useLinkSocial } from './useAccountLink';
import { useUnlinkSocial } from './useAccountLink';
import { useAuthProfile } from './useProfile';
import type { SocialProvider } from './useProfile';
import { canResolveIdentityInType2 } from '@/lib/socialIdentity';
import { consumeSocialLinkReturn } from '@/lib/socialIdentity';
import { resolveIdentityInType2 } from '@/lib/socialIdentity';
import { startLinkRedirect } from '@/lib/socialIdentity';
import { formatPhone } from '@/lib/validators';

const RETURN_TO = '/mypage/profile';

interface ProviderConfig {
  key: SocialProvider;
  name: string;
  thumbBg: string;
  icon: ReactNode;
  /** 안드로이드에서는 노출하지 않는다 */
  hideOnAndroid?: boolean;
}

const PROVIDERS: ProviderConfig[] = [
  { key: 'kakao', name: '카카오', thumbBg: '#FEE500', icon: <IcThumbKakao /> },
  {
    key: 'apple',
    name: 'Apple',
    thumbBg: '#363636',
    icon: <IcThumbApple />,
    hideOnAndroid: true,
  },
  // 네이버 로그인 미사용 — 연동 재개 시 주석 해제
  // { key: 'naver', name: '네이버', thumbBg: '#03C75A', icon: <IcThumbNaver /> },
];

/** 시안 표기 그대로 가운데 4자리를 가린다 */
function maskPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length < 7) return formatPhone(phone) || phone;
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

export function AccountLinkSection() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();
  const isApp = useDeviceStore((s) => s.isApp);
  const osName = useDeviceStore((s) => s.osName);
  const isHydrated = useDeviceStore((s) => s.isHydrated);

  const linkSocial = useLinkSocial();
  const unlinkSocial = useUnlinkSocial();

  const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(
    null,
  );
  const [redirectMessage, setRedirectMessage] = useState<string | null>(null);
  const [unlinkTarget, setUnlinkTarget] = useState<ProviderConfig | null>(null);

  const linkRef = useRef(linkSocial);
  linkRef.current = linkSocial;

  // 소셜 인증에서 돌아온 직후 1회만 소비한다 — 남겨두면 다음 로그인 진입을 오염시킨다
  useEffect(() => {
    const returned = consumeSocialLinkReturn();
    if (!returned) return;

    const name =
      PROVIDERS.find((p) => p.key === returned.provider)?.name ?? '소셜';

    if (returned.status === 'error') {
      showToast({ message: `${name} 연결에 실패했어요.` });
      return;
    }

    setPendingProvider(returned.provider);
    linkRef.current
      .mutateAsync({
        internalUserId: returned.internalUserId,
        loginType: returned.provider,
      })
      .then(() => showToast({ message: `${name} 계정을 연결했어요.` }))
      .catch((error: Error) =>
        showToast({ message: error.message || `${name} 연결에 실패했어요.` }),
      )
      .finally(() => setPendingProvider(null));
  }, []);

  const handleLink = async (config: ProviderConfig) => {
    if (pendingProvider) return;
    setPendingProvider(config.key);

    // 앱 웹뷰 전체 + 웹 Apple(팝업)은 페이지를 떠나지 않는다
    if (canResolveIdentityInType2(config.key, isApp)) {
      try {
        const internalUserId = await resolveIdentityInType2(config.key, isApp);
        await linkSocial.mutateAsync({
          internalUserId,
          loginType: config.key,
        });
        showToast({ message: `${config.name} 계정을 연결했어요.` });
      } catch (error) {
        showToast({
          message:
            (error as Error)?.message || `${config.name} 연결에 실패했어요.`,
        });
      } finally {
        setPendingProvider(null);
      }
      return;
    }

    // 웹 카카오 — same-tab 리다이렉트. 여기서 카카오톡 앱으로 전환된다.
    // 네이버 로그인 미사용 — 연동 재개 시 캐스팅을 'kakao' | 'naver' 로 되돌린다
    setRedirectMessage(`${config.name}로 연결 중...`);
    startLinkRedirect(config.key as 'kakao', RETURN_TO, () => {
      setRedirectMessage(null);
      setPendingProvider(null);
      showToast({ message: `${config.name} 연결에 실패했어요.` });
    });
  };

  const handleUnlink = async () => {
    if (!unlinkTarget) return;
    const target = unlinkTarget;
    setPendingProvider(target.key);
    try {
      await unlinkSocial.mutateAsync({ loginType: target.key });
      showToast({ message: `${target.name} 계정 연결을 해제했어요.` });
    } catch (error) {
      showToast({
        message:
          (error as Error)?.message || `${target.name} 연결해제에 실패했어요.`,
      });
    } finally {
      setPendingProvider(null);
      setUnlinkTarget(null);
    }
  };

  const mobilePhone = profile?.mobilePhone ?? '';
  // 로그인 화면(LoginScene)과 같은 규칙이어야 한다 — 안드로이드만 제외하고,
  // macOS·Windows 브라우저에서도 Apple JS SDK 팝업으로 연동할 수 있다.
  // 하이드레이션 전에는 osName이 비어 있어 판정이 끝난 뒤에 그려야 행이 뒤늦게 튀어나오지 않는다.
  const appleAvailable = isHydrated && osName !== 'Android';
  const visibleProviders = PROVIDERS.filter(
    (p) => !p.hideOnAndroid || appleAvailable,
  );

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="px-[24px] flex flex-col gap-[8px]">
        <p className="text-[17px] leading-[20px] font-bold text-[#363636]">
          계정 연동
        </p>
        <p className="text-[14px] leading-[17px] font-normal text-[#919191]">
          휴대폰 인증 계정 기준으로 소셜 계정을 연결·해제할 수 있어요.
        </p>
      </div>

      <div className="flex flex-col gap-[24px]">
        <AccountLinkRow
          icon={<IcThumbPhone />}
          thumbBg="#FFFFFF"
          title={
            <span className="flex items-center gap-[6px]">
              <span>휴대폰 인증</span>
              <span className="w-px h-[12px] bg-[#E0E0E0]" />
              <span className="text-[#6433DF]">대표계정</span>
            </span>
          }
          subtitle={mobilePhone ? maskPhone(mobilePhone) : '등록된 번호 없음'}
          subtitleMuted={!mobilePhone}
          buttonLabel="변경하기"
          buttonVariant="outline"
          onPress={() => navigate('/mypage/profile/phone')}
        />

        {visibleProviders.map((config) => {
          const linked = findSocialLogin(profile?.socialLogins, config.key);
          const linkedLabel = linked
            ? linked.phoneNumber
              ? maskPhone(linked.phoneNumber)
              : (linked.email ?? '연결됨')
            : '연결 안됨';

          return (
            <AccountLinkRow
              key={config.key}
              icon={config.icon}
              thumbBg={config.thumbBg}
              title={config.name}
              subtitle={linkedLabel}
              subtitleMuted={!linked}
              buttonLabel={linked ? '연결해제' : '연결하기'}
              buttonVariant={linked ? 'unlink' : 'link'}
              pending={pendingProvider === config.key}
              onPress={() =>
                linked ? setUnlinkTarget(config) : handleLink(config)
              }
            />
          );
        })}
      </div>

      <UnlinkConfirmModal
        isOpen={!!unlinkTarget}
        providerName={unlinkTarget?.name ?? ''}
        pending={!!unlinkTarget && pendingProvider === unlinkTarget.key}
        onCancel={() => setUnlinkTarget(null)}
        onConfirm={handleUnlink}
      />

      {redirectMessage && <SocialLinkingDim message={redirectMessage} />}
    </div>
  );
}
