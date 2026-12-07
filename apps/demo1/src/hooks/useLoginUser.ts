import { useAuthStore } from '@/store';

export interface LoginUser {
  biography?: string | null;
  email: string;
  id: number;
  internalUserId: number;
  loginType: string;
  nation: string;
  nickName: string;
  phone: string;
  profileImage: string;
  shopifyLV?: 'level1' | 'level2' | 'level3';
  socialAccessToken?: string;
  socialType?: string;
  userGroups?: string[];
  website?: string | null;
  talkplusLoginToken?: string;
  isDelete?: boolean | null;
  mobilePhone?: string | null;
  isBlock?: boolean | null;
  blockMessage?: string | null;
  blockEndDate?: string | null;
  nfcId?: string | null;
  createdAt?: string | null;
  deletedAt?: string | null;
  socialLogins?: [];
}

export const useLoginUser = () => {
  const { user, accessToken, accessTokenExpiredAfter } = useAuthStore();

  return {
    loginUser: (user as unknown as LoginUser | undefined) ?? null,
    accessToken: accessToken ?? '',
    accessTokenExpiredAfter: accessTokenExpiredAfter ?? 0,
  };
};
