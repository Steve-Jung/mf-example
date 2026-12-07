import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@mf-project/api-client';
import { useAuthStore } from '@mf-project/global-state';
import { syncUserToNative } from '@mf-project/global-state';
import { imageToWebp } from '@/utils/imageToWebp';

/** 연동 가능한 소셜 제공자 — 서버 loginType 값과 글자 그대로 같아야 한다. */
// 네이버 로그인 미사용 — 연동 재개 시 'kakao' | 'apple' | 'naver' 로 되돌린다
export type SocialProvider = 'kakao' | 'apple';

/** GET /auth/profile 의 socialLogins[] 항목 — 연동된 provider만 담겨 온다. */
export interface SocialLogin {
  id: number;
  internalUserId: string;
  loginType: string;
  phoneNumber?: string | null;
  email?: string | null;
}

/** GET /auth/profile 응답 — token-api 공용 래퍼({code,message,data}) 없이 객체가 그대로 온다. */
export interface AuthProfile {
  id: number;
  email: string;
  nickName: string;
  biography: string | null;
  profileImage: string | null;
  mobilePhone?: string | null;
  socialLogins?: SocialLogin[];
}

interface UpdateUserResponse {
  message: string;
  code?: string;
  user: AuthProfile;
}

interface UploadProfileImageResponse {
  message: string;
  code?: string;
  url: string;
  originalname: string;
}

interface CheckDuplicateResponse {
  message: string;
  code?: string;
}

/** POST /auth/check-email — 이메일 중복 존재 코드 */
export const EMAIL_DUPLICATED_CODE = 'E0133';

/** POST /auth/check-nick-name — 닉네임 중복 존재 코드 */
export const NICKNAME_DUPLICATED_CODE = 'E0131';

/** POST /auth/check-nick-name — 사용할 수 없는 닉네임 코드 */
export const NICKNAME_INVALID_CODE = 'E0129';

export interface UpdateUserPatch {
  nickName?: string;
  email?: string;
  biography?: string;
  profileImage?: string;
  mobilePhone?: string;
  /** 폰번호를 바꿀 때만 동봉한다 — verify-certification-code가 내려준 값 */
  verificationCheckCode?: string;
}

export const authProfileQueryKey = ['mypage', 'auth-profile'] as const;

/**
 * 서버 프로필을 auth store에 반영한다. AppNavigation 아바타가 store만 참조해서
 * 여기서 갱신하지 않으면 하단 네비가 옛 사진을 계속 들고 있는다. 앱 웹뷰는 네이티브
 * AsyncStorage에서 유저를 복원하므로 저장분까지 함께 갱신해야 다음 실행에도 유지된다.
 */
export function syncProfileToAuthStore(profile: {
  nickName: string;
  email: string;
  biography: string | null;
  profileImage: string | null;
}) {
  const { user, setUser } = useAuthStore.getState();
  if (!user) return;

  const nickName = profile.nickName ?? user.nickName;
  const email = profile.email ?? user.email;
  const biography = profile.biography ?? null;
  const profileImage = profile.profileImage ?? '';

  const unchanged =
    user.nickName === nickName &&
    user.email === email &&
    (user.biography ?? null) === biography &&
    user.profileImage === profileImage;
  if (unchanged) return;

  setUser({ ...user, nickName, email, biography, profileImage });
  syncUserToNative();
}

const PROFILE_SUMMARY_KEY_PREFIX = ['mypage', 'profile-summary'] as const;

export async function fetchAuthProfile() {
  const res = await apiClient.get('/auth/profile');
  return res as unknown as AuthProfile;
}

/** 정보수정 화면은 이메일이 필요해 profile-summary(이메일 없음) 대신 /auth/profile을 쓴다. */
export function useAuthProfile() {
  const userId = useAuthStore((s) => s.user?.id);

  const query = useQuery({
    queryKey: authProfileQueryKey,
    queryFn: fetchAuthProfile,
    enabled: userId != null,
    staleTime: 30 * 1000,
  });

  // 이전에 어긋난 store도 서버값이 도착하는 시점에 스스로 맞춰져야 한다
  const { data } = query;
  useEffect(() => {
    if (data) syncProfileToAuthStore(data);
  }, [data]);

  return query;
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    // update-user가 부분 업데이트인지 스펙에 명시가 없어, 현재 스냅샷 전체를 베이스로
    // 보내야 수정하지 않은 필드가 유실되지 않는다.
    mutationFn: async (patch: UpdateUserPatch) => {
      const base =
        queryClient.getQueryData<AuthProfile>(authProfileQueryKey) ??
        (await fetchAuthProfile());

      const body = {
        nickName: base.nickName,
        email: base.email,
        biography: base.biography ?? undefined,
        profileImage: base.profileImage ?? undefined,
        ...patch,
      };

      const res = await apiClient.post('/auth/update-user', body);
      return res as unknown as UpdateUserResponse;
    },
    onSuccess: (res, patch) => {
      // 응답의 user는 선택 필드인 데다 수정 전 스냅샷을 돌려주기도 한다 — 방금 보낸 patch를
      // 항상 마지막에 덮어야 갱신이 유실되지 않는다.
      const base =
        res.user ?? queryClient.getQueryData<AuthProfile>(authProfileQueryKey);

      // 인증 코드는 서버 전송 전용이라 캐시에 남으면 프로필 스냅샷이 오염된다
      const cacheablePatch = { ...patch };
      delete cacheablePatch.verificationCheckCode;

      if (base) {
        const next: AuthProfile = { ...base, ...cacheablePatch };
        queryClient.setQueryData<AuthProfile>(authProfileQueryKey, next);
        syncProfileToAuthStore(next);
      }

      queryClient.invalidateQueries({ queryKey: authProfileQueryKey });
      queryClient.invalidateQueries({ queryKey: PROFILE_SUMMARY_KEY_PREFIX });
    },
  });
}

export function useUploadProfileImage() {
  return useMutation({
    mutationFn: async (file: File) => {
      const webp = await imageToWebp(file);
      const formData = new FormData();
      formData.append('file', webp);

      // Content-Type을 직접 지정하면 boundary가 빠진다 — axios가 FormData를 보고 채우게 둔다.
      // 썸네일 파생본(@100/300/500/1000)이 있어야 소비처가 원본을 디코딩하지 않는다
      const res = await apiClient.post('/upload-to-webp', formData);
      return res as unknown as UploadProfileImageResponse;
    },
  });
}

export function useCheckEmail() {
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await apiClient.post('/auth/check-email', { email });
      return res as unknown as CheckDuplicateResponse;
    },
  });
}

export function useCheckNickName() {
  return useMutation({
    mutationFn: async (nickName: string) => {
      const res = await apiClient.post('/auth/check-nick-name', { nickName });
      return res as unknown as CheckDuplicateResponse;
    },
  });
}
