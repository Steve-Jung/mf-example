// GTM 컨테이너 스니펫을 HTML 템플릿에 빌드타임 주입한다(Rsbuild html.tags 형식).
//
// 런타임 로더(ensureGtm)를 쓰지 않는 이유: MF 리모트(demo1·demo2) 번들은 shell 문서 안에서
// 각자 실행되므로 런타임 방식은 전역 플래그 가드가 필수이고, 그 가드가 MF 공유 실패·eager
// 로딩 순서·registerRemotes(force) 재등록에 취약하다. HTML 문서는 앱마다 1개이고 리모트의
// HTML은 shell 문서에 개입할 수 없어, 정적 태그는 구조 자체로 문서당 1회가 보장된다.
// (demo1·demo2의 문서는 standalone 개발 서버에서만 쓰인다)

type HtmlTag = {
  tag: string;
  attrs?: Record<string, string | boolean>;
  children?: string;
  head?: boolean;
  append?: boolean;
};

/**
 * GTM_ID가 비면 빈 배열 — 컨테이너 ID를 아직 못 받은 환경에서 빈 스니펫이 실리지 않는다.
 * ID 교체는 각 앱 `.env.{mode}.now`의 MODERN_PUBLIC_GTM_ID 한 곳만 바꾸면 된다.
 */
export function buildGtmTags(gtmId: string | undefined): HtmlTag[] {
  if (!gtmId) return [];

  return [
    {
      tag: 'script',
      // head 최상단이어야 어떤 앱 번들보다 먼저 dataLayer가 존재한다
      head: true,
      append: false,
      children: [
        // 앱 웹뷰에서는 컨테이너를 로드하지 않는다 — 앱 이벤트는 logEvent 브릿지로
        // Firebase(앱 스트림)에 들어가므로, 여기서 GA4 웹 스트림까지 타면 이중 집계된다.
        '(function(w,d,s,i){if(/MFProject\\/(app|3)/.test(w.navigator.userAgent))return;',
        'if(w.__AF_GTM__)return;w.__AF_GTM__=1;',
        'w.dataLayer=w.dataLayer||[];',
        "w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});",
        'var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;',
        "j.src='https://www.googletagmanager.com/gtm.js?id='+i;",
        'f.parentNode.insertBefore(j,f);',
        `})(window,document,'script',${JSON.stringify(gtmId)});`,
      ].join(''),
    },
    {
      tag: 'noscript',
      head: false,
      append: false,
      children:
        `<iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"` +
        ' height="0" width="0" style="display:none;visibility:hidden"></iframe>',
    },
  ];
}
