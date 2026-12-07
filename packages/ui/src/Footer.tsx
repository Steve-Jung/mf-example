'use client';

import { Fragment } from 'react';
import { useInRouterContext } from 'react-router';
import { useOpenPolicyOverlay } from './common/policyOverlay';
import { APP_NAV_HEIGHT } from './AppNavigation';
import { AfLogo } from './AfLogo';
import { IcChevron } from './icons/IcChevron';

/** 푸터를 숨길 경로 */
const HIDE_EXACT = ['/login', '/auth'];
const HIDE_PREFIX = ['/demo2', '/demo1', '/rsvn/write', '/rsvn/pay'];

interface FooterProps {
  pathname?: string;
  isNativeApp?: boolean;
  /** true면 isNativeApp·경로 숨김 판정을 무시하고 항상 렌더한다 (마이페이지 등 전면 오버레이용) */
  forceVisible?: boolean;
  /** 하단 패딩에 하단 네비 높이분을 포함할지 — 네비를 덮는 화면(마이페이지 등)은 'none' */
  bottomInset?: 'nav' | 'none';
  /** 배경색 override(hex) — 배경이 bg-background 와 다른 화면에 이어 붙일 때 맞춰야
   *  푸터 경계에서 색이 끊겨 보이지 않는다. */
  background?: string;
}

/** 약관 전문은 서버가 소유하므로 공개 약관 화면(/policy)으로 보낸다 */
const POLICY_LINKS = [
  { label: '이용약관', code: 'Service-Terms' },
  { label: '개인정보취급방침', code: 'Privacy-Terms' },
  { label: '위치정보 취급방침', code: 'Location-Terms' },
] as const;

const POLICY_LINK_CLASS = 'text-[12.5px] leading-[15px] text-[#919191]';

/** 크롤러·새 탭이 쓸 실경로는 남기고 평범한 좌클릭만 오버레이로 돌린다 */
function policyHref(code: string) {
  return `/policy/${code}`;
}

function PolicyLink({ code, label }: { code: string; label: string }) {
  // Router 밖(스토리북·유닛테스트)에서 훅은 throw하므로 그때만 하드 내비게이션이다
  const inRouter = useInRouterContext();

  if (!inRouter) {
    return (
      <a href={policyHref(code)} className={POLICY_LINK_CLASS}>
        {label}
      </a>
    );
  }

  return <PolicyOverlayLink code={code} label={label} />;
}

/** 오버레이로 열려면 라우터 훅이 필요하고, 훅은 조건부로 호출할 수 없다 */
function PolicyOverlayLink({ code, label }: { code: string; label: string }) {
  const openPolicy = useOpenPolicyOverlay();

  return (
    <a
      href={policyHref(code)}
      className={POLICY_LINK_CLASS}
      onClick={(e) => {
        // 새 탭·새 창 의도는 가로채지 않는다
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openPolicy(code);
      }}
    >
      {label}
    </a>
  );
}

/** 섹션 사이 가로 구분선 */
function Divider() {
  return <div className="w-full h-px bg-[#EEEEEE]" />;
}

/** 세로 구분선 (텍스트 항목 사이) */
function VDivider() {
  return <div className="w-px h-2.5 bg-[#8589A0] opacity-[0.12]" />;
}

export function Footer({
  pathname = '',
  isNativeApp = false,
  forceVisible = false,
  bottomInset = 'nav',
  background,
}: FooterProps) {
  if (!forceVisible) {
    // 네이티브 앱에서는 푸터 숨김
    if (isNativeApp) return null;

    // 특정 경로에서 푸터 숨김
    if (HIDE_EXACT.includes(pathname)) return null;
    const shouldHide = HIDE_PREFIX.some((prefix) => {
      if (prefix === '/demo1') {
        return pathname.startsWith('/demo1/') && pathname !== '/demo1/';
      }
      return pathname.startsWith(prefix);
    });
    if (shouldHide) return null;
  }

  return (
    <>
      <footer
        className={`w-full flex flex-col gap-3 pt-10 ${background ? '' : 'bg-background'}`}
        style={{
          backgroundColor: background,
          paddingBottom:
            bottomInset === 'nav'
              ? `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 40px)`
              : 'calc(env(safe-area-inset-bottom) + 40px)',
        }}
      >
        {/* ── 법적고지 ──────────────────────────────── */}
        <Divider />

        <div className="flex flex-col gap-1 px-4">
          <p className="text-[12.5px] font-bold leading-[15px] text-[#919191]">
            법적고지
          </p>
          <p className="text-[12.5px] leading-[15px] text-[#919191]">
            데모 주식회사는 통신판매중개자이며, 통신판매의 당사자가 아닙니다.
            판매자가 등록한 상품정보 및 거래 등에 대해 책임을 지지 않습니다.
            <br className="hidden sm:block" />
            단, 데모 주식회사가 판매자로 등록 판매한 상품은 판매자로서 책임을
            부담합니다.
          </p>
        </div>

        {/* ── 고객센터 ──────────────────────────────── */}
        <Divider />

        <div className="flex flex-col gap-1 px-4">
          <p className="text-[12.5px] font-bold leading-[15px] text-[#919191]">
            고객센터
          </p>
          <div className="flex flex-row items-center gap-1.5 max-[285px]:flex-col max-[285px]:items-start">
            <a
              href="mailto:contact@demo.com"
              className="text-[12.5px] leading-[15px] text-[#919191]"
            >
              contact@demo.com
            </a>
            <span className="max-[285px]:hidden">
              <VDivider />
            </span>
            <a
              href="tel:010-0000-0000"
              className="flex flex-row items-center gap-1.5 text-[12.5px] leading-[15px] text-[#919191]"
            >
              <span>010-0000-0000</span>
              <IcChevron />
            </a>
          </div>
        </div>

        {/* ── 회사정보 + 약관 ───────────────────────── */}
        <Divider />

        <div className="flex flex-col gap-5 px-4">
          {/* 회사정보 */}
          <div className="flex flex-col gap-2.5 pt-1">
            <div role="img" aria-label="데모 주식회사 로고">
              <AfLogo width={72} height={19} fill="#AAAAAA" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-row items-center gap-2 max-[297px]:flex-col max-[297px]:items-start max-[297px]:gap-1">
                <span className="text-[12.5px] leading-[15px] text-[#919191]">
                  대표&nbsp;&nbsp;&nbsp;홍길동
                </span>
                <span className="max-[297px]:hidden">
                  <VDivider />
                </span>
                <span className="text-[12.5px] leading-[15px] text-[#919191]">
                  사업자 등록번호&nbsp;&nbsp;&nbsp;000-00-00000
                </span>
              </div>
              <span className="text-[12.5px] leading-[15px] text-[#919191]">
                통신판매업 신고번호&nbsp;&nbsp;&nbsp;0000-데모-0000
              </span>
              <span className="text-[12.5px] leading-[15px] text-[#919191]">
                본점 : 서울특별시 데모구 데모로 1
              </span>
              <span className="text-[12.5px] leading-[15px] text-[#919191]">
                지점 : 서울특별시 데모구 데모로 2
              </span>
            </div>
          </div>

          {/* 약관 링크 */}
          <div className="flex flex-row items-center gap-1.5 max-[292px]:flex-col max-[292px]:items-start">
            {POLICY_LINKS.map((item, index) => (
              <Fragment key={item.code}>
                {index > 0 && (
                  <span className="max-[292px]:hidden">
                    <VDivider />
                  </span>
                )}
                <PolicyLink code={item.code} label={item.label} />
              </Fragment>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
