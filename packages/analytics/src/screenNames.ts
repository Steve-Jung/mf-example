import type { PageViewInput } from './pageView';

type ScreenLabel = Pick<PageViewInput, 'screen_name' | 'screen_class'>;

/**
 * page_view의 의미 있는 화면명 레지스트리. 발화 주체가 shell 하나뿐이라
 * 화면별 이름을 각 라우트가 직접 실을 방법이 없어 여기 모아 둔다.
 *
 * 키는 basename이 벗겨진 경로도 매칭되도록 접미사로 비교한다 — demo1/demo2
 * standalone은 `/review/list`, shell 경유는 `/demo1/review/list`이다.
 */
const SCREEN_LABELS: ReadonlyArray<readonly [RegExp, ScreenLabel]> = [
  [
    /\/notice\/goods\/[^/]+\/?$/,
    { screen_name: 'product_notice_detail', screen_class: 'GoodsNoticePage' },
  ],
  [
    /\/notice\/item\/[^/]+\/?$/,
    { screen_name: 'company_notice_detail', screen_class: 'ItemNoticePage' },
  ],
  [
    /\/review\/list\/?$/,
    { screen_name: 'mypage_review_list', screen_class: 'ReviewListPage' },
  ],
];

export function resolveScreenLabel(pathname: string): ScreenLabel {
  const matched = SCREEN_LABELS.find(([pattern]) => pattern.test(pathname));
  return matched?.[1] ?? { screen_name: pathname, screen_class: pathname };
}
