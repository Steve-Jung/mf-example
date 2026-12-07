import type { PlaceListItem } from '@/types/item';
import type { SetURLSearchParams } from '@modern-js/runtime/router';

// 임시 비활성화(2026-07-18 발견된 버그로 인해) — 원래 이 훅은 type1/type2 상세로 장소시트를
// 거치지 않고 직접 들어온 경우(딥링크 등) 소속 장소를 자동으로 채우고, "장소 열기 → 상세
// 열기" 2단 히스토리를 쌓아 뒤로가기 순서를 맞추는 역할이었다. 그런데 장소시트에서 배를
// 눌러 type1가 세팅된 뒤(현재 ItemDetailModalMount는 비활성이라 상세 자체는 안 보이지만
// URL엔 type1가 남음) 장소시트를 닫으면(port만 삭제) — 이 훅이 "type1는 있는데 port가
// 없다"고 판정해 곧바로 port를 되살려버려 장소 모달이 닫히지 않는 것처럼 보이는 회귀가
// 발생했다. 근본 수정(닫기 액션과 자동복원 액션을 구분) 전까지 통째로 no-op 처리 —
// 지도 자체 동작(포트 클릭/닫기)을 먼저 정상화하는 게 우선이라 사용자 지시로 비활성화.
// 호출부(NaverMapContent.tsx, PlaceMapContent.tsx) 시그니처는 그대로 둬서 재활성화 시
// 이 파일만 되돌리면 된다.
export default function useSyncPlaceFromDetail(
  _places: PlaceListItem[],
  _searchParams: URLSearchParams,
  _setSearchParams: SetURLSearchParams,
  _enabled = true,
) {
  // no-op
}
