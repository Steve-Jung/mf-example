import { logEventToApp } from '@mf-project/bridge';
import type { AnalyticsParamValue } from '@mf-project/bridge';
import { useDeviceStore } from '@mf-project/global-state';
import { pushDataLayer } from './dataLayer';
import type { AnalyticsParams } from './dataLayer';
import { currentServiceKey } from './service';

const LAST_SEARCH_TERM_KEY = 'last_search_term';

const hasSessionStorage = () => typeof sessionStorage !== 'undefined';

const SEARCH_EVENTS = new Set([
  'search_home',
  'search_filter',
  'search_result',
  'search_result_page',
]);

const KEY_EVENTS = new Set([
  'view_item',
  'begin_checkout',
  'add_shipping_info',
  'purchase',
  'page_view',
]);

/** 검색어는 이후 전환 이벤트까지 이어져야 유입 키워드별 성과를 볼 수 있다 */
function carrySearchTerm(
  name: string,
  params: AnalyticsParams,
): AnalyticsParams {
  if (!hasSessionStorage()) return params;

  if (SEARCH_EVENTS.has(name) && typeof params.search_term === 'string') {
    sessionStorage.setItem(LAST_SEARCH_TERM_KEY, params.search_term);
    return params;
  }

  if (KEY_EVENTS.has(name) && !params.search_term) {
    return {
      ...params,
      search_term: sessionStorage.getItem(LAST_SEARCH_TERM_KEY) || '',
    };
  }

  return params;
}

/** 앱 Firebase는 중첩 객체를 못 받는다 — ecommerce를 펼치고 null을 걷어낸다 */
function toNativeParams(
  params: AnalyticsParams,
): Record<string, AnalyticsParamValue> {
  const { ecommerce, ...rest } = params;
  const merged: AnalyticsParams = {
    ...rest,
    ...(ecommerce && typeof ecommerce === 'object'
      ? (ecommerce as AnalyticsParams)
      : {}),
  };

  const out: Record<string, AnalyticsParamValue> = {};
  for (const [k, v] of Object.entries(merged)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'object') continue;
    out[k] = v as AnalyticsParamValue;
  }
  return out;
}

/**
 * 웹/앱 단일 창구. 앱 판정은 인자로 받지 않고 스토어에서 직접 읽는다 —
 * 호출부가 잘못된 값을 넘길 수 있으면 그게 곧 판정 버그의 전파 경로가 된다.
 */
export function trackEvent(name: string, params: AnalyticsParams = {}): void {
  if (typeof window === 'undefined') return;

  const service = currentServiceKey();
  const withTerm = carrySearchTerm(name, params);
  const enriched: AnalyticsParams = {
    service_event_type: `${service}_${name}`,
    ...withTerm,
  };

  if (useDeviceStore.getState().isApp) {
    logEventToApp({ name, params: toNativeParams(enriched) });
    return;
  }

  pushDataLayer(name, enriched);
}
