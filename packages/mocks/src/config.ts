// 목업 모드의 API 주소 — 각 앱 .env.*.now 의 API URL 이 이 값과 같아야 핸들러가 가로챈다
export const MOCK_ITEM_API = 'https://item-api.mock.invalid';
export const MOCK_API = 'https://api.mock.invalid';
export const MOCK_GRAPHQL = `${MOCK_API}/graphql`;

export function isMockingEnabled(): boolean {
  return process.env.MODERN_PUBLIC_API_MOCKING === 'enabled';
}
