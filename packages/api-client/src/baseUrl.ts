// env 미설정 시 undefined가 baseURL로 들어가 상대경로 요청(404)이 나가는 걸 막는다.
// 없으면 콘솔에 원인을 남기고 null 반환 — 호출부는 요청 자체를 내보내지 않는다.
export function getAfApiBaseUrl(): string | null {
  const url = process.env.MODERN_PUBLIC_MF_API_URL;
  if (!url) {
    console.error(
      '[api-client] MODERN_PUBLIC_MF_API_URL 미설정 — 빌드 env(.env.*.now) 확인 필요',
    );
    return null;
  }
  return url;
}
