# MF Project

Modern.js 3 + Module Federation 으로 만든 마이크로 프론트엔드 예제입니다.
Shell(Host) 하나가 Remote1(demo1)·Remote2(demo2) 두 Remote 를 런타임에 불러와 하나의 앱처럼 동작합니다.
모든 API 는 MSW 목업 데이터로 응답하므로 백엔드 없이 바로 실행해 볼 수 있습니다.

## 기술 스택

| 영역            | 사용 기술                                                          |
| --------------- | ------------------------------------------------------------------ |
| 프레임워크      | Modern.js 3 (Rspack) · React 19 · React Router 7                   |
| MFE             | `@module-federation/modern-js-v3` (런타임 `mf-manifest.json` 로드) |
| 모노레포        | pnpm workspace · Turborepo                                         |
| 서버 상태       | TanStack Query v5                                                  |
| 클라이언트 상태 | Zustand                                                            |
| 스타일          | Tailwind CSS 3                                                     |
| 목업 API        | MSW (`packages/mocks`)                                             |
| 지도            | Naver Maps JS API v3 (선택)                                        |

## 빠른 시작

요구 사항: Node.js 20 이상, pnpm 9

```bash
pnpm install
pnpm dev
```

브라우저에서 http://localhost:3000 을 엽니다.

| 앱           | 포트 | 역할                                                     |
| ------------ | ---- | -------------------------------------------------------- |
| `apps/shell` | 3000 | Host — 통합 진입점, 라우팅, 공통 레이아웃, 로그인 (SSR)  |
| `apps/demo1` | 3002 | Remote1 — URL 기반 모달 스택 데모 (CSR)                  |
| `apps/demo2` | 3001 | Remote2 — 지도 데모: 탭·클러스터링·길찾기·게시물 (CSR)   |

개별 실행: `pnpm dev:shell` / `pnpm dev:demo1` / `pnpm dev:demo2`
(Remote 는 Shell 을 통해 `/demo1`, `/demo2` 경로로 접속하는 것이 기본입니다.)

```
브라우저
  └─ Shell (:3000, SSR)
       ├─ /demo1/*  → Remote1 (:3002) 번들을 런타임에 로드 (CSR)
       └─ /demo2/*  → Remote2 (:3001) 번들을 런타임에 로드 (CSR)
```

## 환경 변수

각 앱 폴더에 모드별 env 파일이 있습니다. `modern.config.ts` 가 `APP_ENV` 에 맞는 파일을 읽어 빌드 타임에 주입합니다.

| 파일                         | 사용 시점                           |
| ---------------------------- | ----------------------------------- |
| `apps/*/.env.local.now`      | `pnpm dev` (`APP_ENV=local`)        |
| `apps/*/.env.production.now` | `pnpm build` (`APP_ENV=production`) |
| `apps/*/.env.example`        | 키 목록 예시                        |

기본값은 `MODERN_PUBLIC_API_MOCKING=enabled` 이며, 이때 모든 API 요청은 MSW 가 가로채 `packages/mocks` 의 픽스처로 응답합니다.

### 실제 백엔드로 전환하기

1. 각 앱의 `.env.*.now` 에서 `MODERN_PUBLIC_API_MOCKING` 줄을 지웁니다.
2. API 주소를 실제 서버로 바꿉니다. (`MODERN_PUBLIC_API_URL`, `MODERN_PUBLIC_API_SERVER_URL`, `MODERN_PUBLIC_MF_API_URL`, `MODERN_PUBLIC_GQL_API_BASE_URL` 등)
3. 배포 주소는 `MODERN_PUBLIC_WEB_ORIGIN`, `ASSET_PREFIX`, `MF_DEMO1_URL`, `MF_DEMO2_URL` 로 지정합니다.

### 선택 연동 (키가 비어 있으면 건너뜀)

| 연동             | env                                 | 비어 있을 때 동작                    |
| ---------------- | ----------------------------------- | ------------------------------------ |
| 네이버 지도      | `MODERN_PUBLIC_NAVER_CLIENT_ID`       | 지도 영역에 키 설정 안내 문구 표시   |
| 카카오 로그인    | `MODERN_PUBLIC_KAKAO_API_KEY`         | SDK 없이 데모 계정으로 (목업) 로그인 |
| 애플 로그인      | `MODERN_PUBLIC_APPLE_CLIENT_ID`       | SDK 없이 데모 계정으로 (목업) 로그인 |
| 채널톡           | `MODERN_PUBLIC_CHANNEL_TALK_KEY`      | 스크립트를 로드하지 않음             |
| GTM              | `MODERN_PUBLIC_GTM_ID`                | GTM 태그를 넣지 않음                 |
| 앱 다운로드 링크 | `MODERN_PUBLIC_APPSFLYER_ONELINK_URL` | 앱 다운로드·열기 버튼 숨김           |

네이버 지도 키는 [NAVER Cloud Platform](https://www.ncloud.com/product/applicationService/maps) 에서 Maps Application 을 만들고, Web 서비스 URL 에 `http://localhost:3000` 을 등록한 뒤 Client ID 를 `MODERN_PUBLIC_NAVER_CLIENT_ID` 에 넣으면 됩니다.

## 폴더 구조

```
mf-project/
├─ apps/
│  ├─ shell/              # MF Host (:3000)
│  ├─ demo1/              # MF Remote1 (:3002)
│  └─ demo2/              # MF Remote2 (:3001)
├─ packages/
│  ├─ analytics/          # 이벤트 수집 래퍼
│  ├─ api-client/         # axios·GraphQL 클라이언트
│  ├─ auth/               # 인증 API·가드
│  ├─ bridge/             # RN WebView ↔ Web 브릿지
│  ├─ federation-config/  # MF shared 모듈·env 로더·GTM 태그
│  ├─ global-state/       # 전역 Zustand 스토어
│  ├─ linking/            # 공유 링크·origin 헬퍼
│  ├─ mocks/              # MSW 핸들러·픽스처
│  ├─ service-registry/   # 서비스 목록 (add-service 가 갱신)
│  ├─ types/              # 공용 타입
│  └─ ui/                 # 공용 UI·지도 코어
├─ scripts/
│  ├─ add-service.mjs     # 새 Remote 서비스 생성
│  └─ templates/app/      # 새 서비스 템플릿
├─ patches/               # pnpm patch (Modern.js runtime)
└─ turbo.json
```

## 새 Remote 추가

```bash
pnpm add-service
```

`scripts/templates/app` 을 복사해 새 앱을 만들고 `packages/service-registry` 에 등록합니다.

## 스크립트

| 명령          | 설명               |
| ------------- | ------------------ |
| `pnpm dev`    | 3개 앱 동시 실행   |
| `pnpm build`  | 전체 프로덕션 빌드 |
| `pnpm lint`   | ESLint             |
| `pnpm format` | Prettier           |

## 라이선스

데모 예제입니다. 포함된 상호·연락처·이미지는 모두 가상의 데모 값입니다.
