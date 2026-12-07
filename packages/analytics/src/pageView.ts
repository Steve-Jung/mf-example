import { useAuthStore, useDeviceStore } from '@mf-project/global-state';
import type { AnalyticsParams } from './dataLayer';

export interface PageViewInput {
  screen_name: string;
  screen_class: string;
  client_platform?: string;
}

function referrerPath(): string {
  try {
    return document.referrer ? new URL(document.referrer).pathname : '';
  } catch {
    return '';
  }
}

function entrySource(): string {
  try {
    return new URLSearchParams(window.location.search).get('source') || '';
  } catch {
    return '';
  }
}

function platform(): string {
  const { isApp, osName } = useDeviceStore.getState();
  if (!isApp) return 'web';
  if (osName === 'iOS') return 'ios';
  if (osName === 'Android') return 'aos';
  return 'app';
}

export function getPageViewParams(input: PageViewInput): AnalyticsParams {
  const { isLogin, user } = useAuthStore.getState();
  const userId = user?.id;

  return {
    screen_name: input.screen_name,
    screen_class: input.screen_class,
    user_id: isLogin && userId ? String(userId) : null,
    is_logged_in: isLogin,
    client_platform: input.client_platform || platform(),
    previous_screen: referrerPath(),
    entry_source: entrySource(),
  };
}
