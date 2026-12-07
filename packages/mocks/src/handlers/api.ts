import { http } from 'msw';
import { HttpResponse } from 'msw';
import type { RequestHandler } from 'msw';
import { MOCK_API } from '../config';
import { apiData } from '../envelope';
import { readPaging } from '../envelope';
import { searchList } from '../envelope';
import { DEMO_USER_ID } from '../fixtures/api/auth';
import { PROFILE_IMAGES } from '../fixtures/api/auth';
import { WITHDRAW_REASONS } from '../fixtures/api/auth';
import { authProfileBody } from '../fixtures/api/auth';
import { getProfile } from '../fixtures/api/auth';
import { issueTokens } from '../fixtures/api/auth';
import { loginSuccessBody } from '../fixtures/api/auth';
import { loginUserBody } from '../fixtures/api/auth';
import { policiesToAgree } from '../fixtures/api/auth';
import { profileSummary } from '../fixtures/api/auth';
import { randomNickname } from '../fixtures/api/auth';
import { updateProfile } from '../fixtures/api/auth';
import type { MockSocialLogin } from '../fixtures/api/auth';
import { CCTVS } from '../fixtures/api/search';
import { SPOTS } from '../fixtures/api/search';
import { ITEM_STORES } from '../fixtures/api/search';
import { activityFeed } from '../fixtures/api/search';
import { livePosts } from '../fixtures/api/search';
import type { MockPost } from '../fixtures/api/search';
import { inBounds } from '../fixtures/api/search';
import { parkingLotsNear } from '../fixtures/api/search';
import { searchPosts } from '../fixtures/api/search';
import { searchCompanies } from '../fixtures/api/search';
import { searchReports } from '../fixtures/api/search';
import { searchCategory } from '../fixtures/api/search';
import { searchSpots } from '../fixtures/api/search';
import { spotPolygon } from '../fixtures/api/search';
import { directions } from '../fixtures/api/weather';
import { reverseGeoCode } from '../fixtures/api/weather';
import { seasonCategory } from '../fixtures/api/weather';
import { weatherForecast } from '../fixtures/api/weather';
import { photo } from '../fixtures/api/shared';
import { postCountOf } from '../fixtures/api/auth';
import { PORTS } from '../fixtures/shared/places';
import { findSharedUser } from '../fixtures/shared/users';
import { userAvatar } from '../fixtures/shared/users';

type Body = Record<string, unknown>;

const api = (path: string) => `${MOCK_API}${path}`;

async function readBody(request: Request): Promise<Body> {
  try {
    const data: unknown = await request.clone().json();
    return data && typeof data === 'object' ? (data as Body) : {};
  } catch {
    return {};
  }
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function num(url: URL, ...keys: string[]): number | null {
  for (const k of keys) {
    const v = url.searchParams.get(k);
    if (v !== null && v !== '' && !Number.isNaN(Number(v))) return Number(v);
  }
  return null;
}

const DEMO_CERT_CODE = '0000';

// /auth/* 성공 응답에 code 가 있으면 클라이언트가 실패로 판정하므로 넣지 않는다
const ok = (fields: Body = {}) =>
  HttpResponse.json({ message: 'ok', ...fields });

let uploadSeq = 0;
function uploadedUrl(): string {
  uploadSeq += 1;
  return photo({
    kind: 'post',
    label: '업로드한 사진',
    seed: `mf-upload-${Date.now()}-${uploadSeq}`,
    width: 600,
    height: 600,
  });
}

const authHandlers: RequestHandler[] = [
  http.post(api('/auth/refresh'), () => {
    const { accessToken, refreshToken, accessTokenExpiredAfter } =
      issueTokens();
    return HttpResponse.json({
      accessToken,
      refreshToken,
      accessTokenExpiredAfter,
    });
  }),

  http.post(api('/auth/send-certification-code'), () =>
    ok({ messageId: `mock-sms-${Date.now()}` }),
  ),

  // 호출부가 message 값을 messageId 로 쓴다
  http.post(api('/auth/send-certification-code-kakao'), () =>
    HttpResponse.json({ message: `mock-kakao-${Date.now()}` }),
  ),

  // 데모 인증번호는 0000 고정 — 그 외 값은 클라이언트가 불일치(E0115)로 처리한다
  http.post(api('/auth/verify-certification-code'), async ({ request }) => {
    const body = await readBody(request);
    if (str(body.codeFromClient) !== DEMO_CERT_CODE) {
      return HttpResponse.json({
        message: '인증번호가 일치하지 않습니다.',
        code: 'E0115',
      });
    }
    return ok({ verificationCheckCode: `mock-verified-${Date.now()}` });
  }),

  http.post(api('/auth/login-by-mobile'), async ({ request }) => {
    const body = await readBody(request);
    const phone = str(body.mobilePhone);
    if (phone) updateProfile({ mobilePhone: phone });
    return HttpResponse.json(loginSuccessBody('mobile'));
  }),

  http.post(api('/auth/login-by-kakao'), () =>
    HttpResponse.json(loginSuccessBody('kakao')),
  ),
  http.post(api('/auth/login-by-apple'), () =>
    HttpResponse.json(loginSuccessBody('apple')),
  ),
  http.post(api('/auth/login-by-naver'), () =>
    HttpResponse.json(loginSuccessBody('naver')),
  ),
  http.post(api('/auth/logout'), () => ok()),

  http.post(api('/auth/create-user'), async ({ request }) => {
    const body = await readBody(request);
    const p = getProfile();
    updateProfile({
      nickName: str(body.nickName) ?? p.nickName,
      email: str(body.email) ?? p.email,
      profileImage: str(body.profileImage) ?? p.profileImage,
      mobilePhone: str(body.mobilePhone) ?? p.mobilePhone,
    });
    return ok({ user: loginUserBody(str(body.loginType) ?? 'mobile') });
  }),

  http.get(api('/auth/random-nickname'), () =>
    HttpResponse.json(randomNickname()),
  ),
  http.get(api('/auth/profile-images'), () =>
    HttpResponse.json(PROFILE_IMAGES),
  ),
  http.get(api('/auth/user-policies-to-agree'), () =>
    HttpResponse.json(policiesToAgree()),
  ),

  http.post(api('/auth/user-policies'), async ({ request }) => {
    const body = await readBody(request);
    const list = Array.isArray(body.policyAgreements)
      ? body.policyAgreements
      : [];
    const ids = list
      .map((a) =>
        a && typeof a === 'object' ? Number((a as Body).policyId) : NaN,
      )
      .filter((n) => !Number.isNaN(n));
    const merged = Array.from(
      new Set([...getProfile().agreedPolicyIds, ...ids]),
    );
    updateProfile({ agreedPolicyIds: merged });
    return ok();
  }),

  http.post(
    api('/auth/search-user-by-email-and-mobile'),
    async ({ request }) => {
      const body = await readBody(request);
      return ok({
        email: str(body.email) ?? getProfile().email,
        mobilePhone: str(body.mobilePhone) ?? getProfile().mobilePhone,
      });
    },
  ),

  http.post(api('/auth/change-mobile-phone'), async ({ request }) => {
    const body = await readBody(request);
    const next = str(body.newMobilePhone);
    if (next) updateProfile({ mobilePhone: next });
    return ok();
  }),

  http.get(api('/auth/profile'), () => HttpResponse.json(authProfileBody())),

  http.post(api('/auth/update-user'), async ({ request }) => {
    const body = await readBody(request);
    const p = getProfile();
    updateProfile({
      nickName: str(body.nickName) ?? p.nickName,
      email: str(body.email) ?? p.email,
      biography:
        typeof body.biography === 'string' ? body.biography : p.biography,
      profileImage: str(body.profileImage) ?? p.profileImage,
      mobilePhone: str(body.mobilePhone) ?? p.mobilePhone,
    });
    return ok({ user: authProfileBody() });
  }),

  http.post(api('/auth/check-email'), () => ok()),
  http.post(api('/auth/check-nick-name'), () => ok()),

  http.post(api('/auth/social-user-create'), async ({ request }) => {
    const body = await readBody(request);
    const loginType = str(body.loginType) ?? 'kakao';
    const p = getProfile();
    const socialLogin: MockSocialLogin = {
      id: Date.now() % 100000,
      internalUserId: str(body.internalUserId) ?? `mock-${loginType}-user`,
      loginType,
      phoneNumber: p.mobilePhone,
      email: p.email,
    };
    updateProfile({
      socialLogins: [
        ...p.socialLogins.filter((s) => s.loginType !== loginType),
        socialLogin,
      ],
    });
    return ok({ socialLogin });
  }),

  http.post(api('/auth/social-user-delete'), async ({ request }) => {
    const body = await readBody(request);
    const loginType = str(body.loginType);
    updateProfile({
      socialLogins: getProfile().socialLogins.filter(
        (s) => s.loginType !== loginType,
      ),
    });
    return ok();
  }),

  http.get(api('/auth/withdraw-reasons-by-category'), () =>
    HttpResponse.json(WITHDRAW_REASONS),
  ),
  http.post(api('/auth/withdraw'), () => ok()),
];

const uploadHandlers: RequestHandler[] = [
  http.post(api('/upload-to-webp'), async ({ request }) => {
    let originalname = 'image.webp';
    try {
      const form = await request.formData();
      const file = form.get('file');
      if (file && typeof file === 'object' && 'name' in file && file.name)
        originalname = String(file.name);
    } catch {
      // 폼 파싱 실패여도 업로드 슬롯은 채워야 한다
    }
    return ok({ url: uploadedUrl(), originalname });
  }),

  http.post(api('/upload-multi-to-webp'), async ({ request }) => {
    let count = 1;
    try {
      const form = await request.formData();
      count = Math.max(form.getAll('files').length, 1);
    } catch {
      count = 1;
    }
    return HttpResponse.json(
      Array.from({ length: count }, (_, i) => ({
        url: uploadedUrl(),
        originalname: `image-${i}.webp`,
        mimetype: 'image/webp',
      })),
    );
  }),
];

const profileHandlers: RequestHandler[] = [
  http.get(api('/profile/:userId/summary'), ({ params }) => {
    const id = Number(params.userId);
    if (id === DEMO_USER_ID || Number.isNaN(id))
      return apiData(profileSummary());
    const user = findSharedUser(id);
    if (user.id !== id) {
      return apiData({
        ...profileSummary(),
        userNickName: `상품친구${id}`,
        userBiography: '',
        userProfileImage: userAvatar(id, 200, `상품친구${id}`),
        postCount: 0,
      });
    }
    return apiData({
      ...profileSummary(),
      userNickName: user.nickName,
      userBiography: user.biography,
      userProfileImage: userAvatar(user.id),
      postCount: postCountOf(user.id),
    });
  }),

  http.get(api('/home-v2/module/season-category'), () =>
    apiData(seasonCategory()),
  ),
];

function postMarker(l: MockPost) {
  return {
    id: l.id,
    index: 'posts',
    catchDate: l.catchDate,
    createdAt: l.createdAt,
    categoryTitle: l.categoryTitle,
    latitude: l.latitude,
    longitude: l.longitude,
    locationType: l.locationType,
    userId: l.userId,
  };
}

function postDetail(l: MockPost) {
  return {
    id: l.id,
    mainImage: l.mainImage,
    address: l.address,
    categoryTitle: l.categoryTitle,
    createdAt: l.createdAt,
    catchDate: l.catchDate,
    userNickName: l.userNickName,
    smallAddress: l.smallAddress,
    catchMethodType: l.catchMethodType,
    liveBaitKind: l.liveBaitKind,
    lureKind: l.lureKind,
    locationType: l.locationType,
    locationDetail: l.locationDetail,
    pasteBaitEtc: l.pasteBaitEtc,
  };
}

const mapPosts = ({ request }: { request: Request }) => {
  const url = new URL(request.url);
  const { offset, limit } = readPaging(url, 10000);
  const list = livePosts()
    .filter((l) => inBounds(url, l.latitude, l.longitude))
    .map(postMarker);
  return searchList(list, offset, limit);
};

const searchHandlers: RequestHandler[] = [
  http.get(api('/search/v2'), ({ request }) => {
    const url = new URL(request.url);
    const query =
      url.searchParams.get('query') ?? url.searchParams.get('keyword') ?? '';
    const index = url.searchParams.get('index') ?? 'total';
    const { offset, limit } = readPaging(url, 20);
    const lat = num(url, 'latitude', 'lat');
    const lon = num(url, 'longitude', 'lng', 'lon');

    const page = <T>(items: T[]) => ({
      total: items.length,
      offset,
      result: items.slice(offset, offset + limit),
    });

    const categories = {
      category: () => ({ categoryResult: page(searchCategory(query)) }),
      'reservation-company': () => ({
        reservationCompanyResult: page(searchCompanies(query, lat, lon)),
      }),
      'reservation-company-report': () => ({
        reservationCompanyReportResult: page(searchReports(query)),
      }),
      posts: () => ({ postsResult: page(searchPosts(query)) }),
      spots: () => ({ spotsResult: page(searchSpots(query)) }),
    } as const;

    const result =
      index in categories
        ? categories[index as keyof typeof categories]()
        : Object.values(categories).reduce(
            (acc, fn) => ({ ...acc, ...fn() }),
            {},
          );

    const total = Object.values(
      result as Record<string, { total: number }>,
    ).reduce((s, c) => s + c.total, 0);
    return HttpResponse.json({ total, result });
  }),

  http.get(api('/search/latest-activities'), ({ request }) => {
    const { offset, limit } = readPaging(new URL(request.url), 10);
    return searchList(activityFeed(false), offset, limit);
  }),

  http.get(api('/search/favorite-activities/:userId'), ({ request }) => {
    const { offset, limit } = readPaging(new URL(request.url), 10);
    return searchList(activityFeed(true), offset, limit);
  }),

  http.get(api('/search/map/posts'), mapPosts),
  http.get(api('/search/map'), mapPosts),

  // 응답이 봉투 없는 배열이어야 한다
  http.get(api('/search/posts'), ({ request }) => {
    const url = new URL(request.url);
    const ids = new Set(
      (url.searchParams.get('ids') ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n)),
    );
    return HttpResponse.json(
      livePosts()
        .filter((l) => ids.has(l.id))
        .map(postDetail),
    );
  }),

  http.get(api('/search/posts-by-spot'), ({ request }) => {
    const url = new URL(request.url);
    const spotId = Number(url.searchParams.get('spotId'));
    const { offset, limit } = readPaging(url, 50);
    const list = livePosts()
      .filter((l) => l.spotId === spotId)
      .map((l) => ({
        id: l.id,
        index: l.index,
        mainImage: l.mainImage,
        imagesArray: l.imagesArray,
        createdAt: l.createdAt,
        catchDate: l.catchDate,
        address: l.address,
        smallAddress: l.smallAddress,
        seaNameDetail: l.seaNameDetail,
        spotName: l.spotName,
        userId: l.userId,
        userNickName: l.userNickName,
        userProfileImage: l.userProfileImage,
        latitude: l.latitude,
        longitude: l.longitude,
        categoryTitle: l.categoryTitle,
        categorySize: l.categorySize,
        catchMethodType: l.catchMethodType,
        lureKind: l.lureKind,
        liveBaitKind: l.liveBaitKind,
        pasteBaitEtc: l.pasteBaitEtc,
        rigColorLabel: l.rigColorLabel,
        rigColorHex: l.rigColorHex,
      }));
    return searchList(list, offset, limit);
  }),

  http.get(api('/search/spots'), ({ request }) => {
    const url = new URL(request.url);
    const { offset, limit } = readPaging(url, 10000);
    const keyword =
      url.searchParams.get('keyword') ?? url.searchParams.get('query') ?? '';
    const list = SPOTS.filter(
      (s) =>
        inBounds(url, s.latitude, s.longitude) &&
        (!keyword || s.spotName.includes(keyword)),
    );
    return searchList(list, offset, limit);
  }),

  http.get(api('/search/map/spots'), ({ request }) => {
    const url = new URL(request.url);
    const { offset, limit } = readPaging(url, 50);
    const list = SPOTS.filter((s) =>
      inBounds(url, s.latitude, s.longitude),
    ).map((s) => ({
      ...s,
      inPolygon: spotPolygon(s),
    }));
    return searchList(list, offset, limit);
  }),

  http.get(api('/search/map/live'), ({ request }) => {
    const url = new URL(request.url);
    const { offset, limit } = readPaging(url, 10000);
    return searchList(
      CCTVS.filter((c) => inBounds(url, c.latitude, c.longitude)),
      offset,
      limit,
    );
  }),

  http.get(api('/search/map/item-stores'), ({ request }) => {
    const url = new URL(request.url);
    const { offset, limit } = readPaging(url, 10000);
    return searchList(
      ITEM_STORES.filter((s) => inBounds(url, s.latitude, s.longitude)),
      offset,
      limit,
    );
  }),

  http.get(api('/search/map/parking-lots'), ({ request }) => {
    const url = new URL(request.url);
    const top = num(url, 'top');
    const bottom = num(url, 'bottom');
    const left = num(url, 'left');
    const right = num(url, 'right');
    const lat =
      top !== null && bottom !== null ? (top + bottom) / 2 : PORTS[0].lat;
    const lon =
      left !== null && right !== null ? (left + right) / 2 : PORTS[0].lng;
    const { offset, limit } = readPaging(url, 50);
    return searchList(parkingLotsNear(lat, lon), offset, limit);
  }),
];

const utilHandlers: RequestHandler[] = [
  http.get(api('/api/weather-forecast-by-location'), ({ request }) => {
    const url = new URL(request.url);
    const lat = num(url, 'lat', 'latitude') ?? PORTS[0].lat;
    const lon = num(url, 'lon', 'lng', 'longitude') ?? PORTS[0].lng;
    return HttpResponse.json(weatherForecast(lat, lon));
  }),

  http.post(api('/api/shootWeather'), () =>
    HttpResponse.json({ message: 'ok' }),
  ),

  http.get(api('/api/reverseGeoCode'), ({ request }) => {
    const url = new URL(request.url);
    const lat = num(url, 'lat') ?? PORTS[0].lat;
    const lon = num(url, 'lon', 'lng') ?? PORTS[0].lng;
    return HttpResponse.json(reverseGeoCode(lat, lon));
  }),

  http.get(api('/api/naver-directions15'), ({ request }) => {
    const url = new URL(request.url);
    const startLat = num(url, 'start.lat') ?? 37.5665;
    const startLon = num(url, 'start.lon') ?? 126.978;
    const goalLat = num(url, 'goal.lat') ?? PORTS[0].lat;
    const goalLon = num(url, 'goal.lon') ?? PORTS[0].lng;
    const option = url.searchParams.get('option') ?? 'traoptimal';
    const route = directions(startLat, startLon, goalLat, goalLon);
    if (url.searchParams.get('fueltype') === 'diesel') {
      route.summary.fuelPrice = Math.round(route.summary.fuelPrice * 0.9);
    }
    return apiData({ [option]: [route] });
  }),
];

export const apiHandlers: RequestHandler[] = [
  ...authHandlers,
  ...uploadHandlers,
  ...profileHandlers,
  ...searchHandlers,
  ...utilHandlers,
];
