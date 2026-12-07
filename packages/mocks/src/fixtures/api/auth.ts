import { photo } from './shared';
import { userAvatar } from './shared';
import { DEMO_USER_BIO } from '../shared/users';
import { DEMO_USER_EMAIL } from '../shared/users';
import { DEMO_USER_ID } from '../shared/users';
import { DEMO_USER_NICKNAME } from '../shared/users';
import { DEMO_USER_TEL } from '../shared/users';
import { postStore } from '../shared/posts';

export { DEMO_USER_ID } from '../shared/users';

export interface MockSocialLogin {
  id: number;
  internalUserId: string;
  loginType: string;
  phoneNumber?: string | null;
  email?: string | null;
}

export interface MockProfileState {
  id: number;
  email: string;
  nickName: string;
  biography: string | null;
  profileImage: string | null;
  website: string | null;
  mobilePhone: string;
  socialLogins: MockSocialLogin[];
  agreedPolicyIds: number[];
}

const STORAGE_KEY = 'mf-mock:demo-profile-v3';

const INITIAL_PROFILE: MockProfileState = {
  id: DEMO_USER_ID,
  email: DEMO_USER_EMAIL,
  nickName: DEMO_USER_NICKNAME,
  biography: DEMO_USER_BIO,
  profileImage: userAvatar(DEMO_USER_ID),
  website: null,
  mobilePhone: DEMO_USER_TEL,
  socialLogins: [],
  agreedPolicyIds: [],
};

// 새로고침 후에도 수정값이 유지되려면 브라우저 저장소에 보관해야 한다
function load(): MockProfileState {
  try {
    if (typeof localStorage === 'undefined') return { ...INITIAL_PROFILE };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...INITIAL_PROFILE };
    return { ...INITIAL_PROFILE, ...(JSON.parse(raw) as Partial<MockProfileState>) };
  } catch {
    return { ...INITIAL_PROFILE };
  }
}

let profile: MockProfileState = load();

export function getProfile(): MockProfileState {
  return profile;
}

export function updateProfile(patch: Partial<MockProfileState>): MockProfileState {
  profile = { ...profile, ...patch };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // 저장소 접근이 막혀도 메모리 상태로 계속 동작해야 한다
  }
  return profile;
}

export function authProfileBody() {
  const p = profile;
  return {
    id: p.id,
    email: p.email,
    nickName: p.nickName,
    biography: p.biography,
    profileImage: p.profileImage,
    mobilePhone: p.mobilePhone,
    socialLogins: p.socialLogins,
  };
}

export function loginUserBody(loginType: string) {
  const p = profile;
  return {
    id: p.id,
    internalUserId: p.id,
    email: p.email,
    nickName: p.nickName,
    phone: p.mobilePhone,
    mobilePhone: p.mobilePhone,
    nation: 'KR',
    profileImage: p.profileImage ?? '',
    loginType,
    userGroups: [] as string[],
    biography: p.biography,
    website: p.website,
    isBlock: false,
    nfcId: '',
    createdAt: '2026-01-15T09:00:00.000Z',
    socialLogins: p.socialLogins,
    blockMessage: null,
    blockEndDate: null,
  };
}

function base64Url(input: string): string {
  return btoa(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const ONE_YEAR_S = 365 * 24 * 60 * 60;

/** 클라이언트가 payload를 디코드하므로 유효한 JWT 형태여야 한다 */
export function issueTokens() {
  const nowS = Math.floor(Date.now() / 1000);
  const exp = nowS + ONE_YEAR_S;
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const access = base64Url(
    JSON.stringify({ sub: String(DEMO_USER_ID), id: DEMO_USER_ID, email: profile.email, type: 'access', iat: nowS, exp }),
  );
  const refresh = base64Url(
    JSON.stringify({ sub: String(DEMO_USER_ID), id: DEMO_USER_ID, type: 'refresh', iat: nowS, exp }),
  );
  return {
    accessToken: `${header}.${access}.mock-signature`,
    refreshToken: `${header}.${refresh}.mock-signature`,
    accessTokenExpiredAfter: exp,
  };
}

export function loginSuccessBody(loginType: string) {
  return {
    message: 'ok',
    ...issueTokens(),
    user: loginUserBody(loginType),
  };
}

export interface MockPolicy {
  id: number;
  title: string;
  content: string;
  isRequired: boolean;
}

export const POLICIES: MockPolicy[] = [
  {
    id: 1,
    title: '서비스 이용약관 동의',
    content:
      '<h3>제1조 (목적)</h3><p>이 약관은 데모 상품 서비스의 이용 조건과 절차를 정하는 것을 목적으로 합니다.</p><h3>제2조 (데모 안내)</h3><p>이 서비스는 시연용으로 실제 거래가 이루어지지 않습니다.</p>',
    isRequired: true,
  },
  {
    id: 2,
    title: '개인정보 수집·이용 동의',
    content:
      '<p>수집 항목: 닉네임, 이메일, 휴대폰 번호</p><p>이용 목적: 회원 식별 및 서비스 제공</p><p>보유 기간: 회원 탈퇴 시까지</p>',
    isRequired: true,
  },
  {
    id: 3,
    title: '위치기반서비스 이용약관 동의',
    content: '<p>주변 상품 스팟과 날씨 정보를 제공하기 위해 위치 정보를 이용합니다.</p>',
    isRequired: true,
  },
  {
    id: 4,
    title: '마케팅 정보 수신 동의',
    content: '<p>이벤트와 할인 소식을 푸시·문자로 받아볼 수 있습니다.</p>',
    isRequired: false,
  },
];

export function policiesToAgree(): MockPolicy[] {
  const agreed = new Set(profile.agreedPolicyIds);
  return POLICIES.filter((p) => !agreed.has(p.id));
}

export const PROFILE_IMAGES = Array.from({ length: 8 }, (_, i) => ({
  png: photo({ kind: 'user', seed: `mf-avatar-${i + 1}`, width: 300, height: 300 }),
}));

const NICK_PREFIX = ['은빛', '새벽', '파도', '물결', '노을', '바람', '푸른', '대물'];
const NICK_SUFFIX = ['카테고리 K', '카테고리 C', '카테고리 B', '카테고리 A', '카테고리 I', '카테고리 J', '카테고리 G', '카테고리 H'];

export function randomNickname(): string {
  const a = NICK_PREFIX[Math.floor(Math.random() * NICK_PREFIX.length)];
  const b = NICK_SUFFIX[Math.floor(Math.random() * NICK_SUFFIX.length)];
  return `${a}${b}${Math.floor(100 + Math.random() * 900)}`;
}

export const WITHDRAW_REASONS = [
  {
    category: '서비스 이용',
    reasons: ['원하는 상품 정보가 부족해요', '앱 사용이 불편해요', '알림이 너무 많아요', '직접 입력'],
  },
  {
    category: '상품 이용',
    reasons: ['원하는 상품이 없어요', '이용 과정이 복잡해요', '직접 입력'],
  },
  {
    category: '상품/주문배송',
    reasons: ['배송이 느려요', '직접 입력'],
  },
  {
    category: '기타',
    reasons: ['다른 계정을 사용할 예정이에요', '개인정보가 걱정돼요', '직접 입력'],
  },
];

export function postCountOf(userId: number): number {
  return postStore.list.filter((log) => log.userId === userId).length;
}

export function profileSummary() {
  const p = profile;
  return {
    userNickName: p.nickName,
    userBiography: p.biography ?? '',
    userProfileImage: p.profileImage ?? '',
    userWebsite: p.website ?? '',
    postCount: postCountOf(DEMO_USER_ID),
    followerCount: 34,
    followingCount: 21,
    badgeCount: 5,
    circleCount: 2,
  };
}
