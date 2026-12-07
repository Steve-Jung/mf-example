// 예약 전용 검색 모달 — 지역(2depth)/카테고리/이용일/예약인원 아코디언 4항목 공용 타입

export type SearchSection = 'region' | 'species' | 'date' | 'personnel';

// "시도 전체"와 "특정 시군구"는 상호 배타 — 단일 슬롯이라 전체 선택 시 개별 선택이 자동으로 사라진다.
export interface RegionSelection {
  sidoCode: string;
  sidoName: string;
  sigunguCode: string;
  sigunguName: string;
}
export type RegionValue = RegionSelection | null;

export interface SearchResult {
  region: RegionValue;
  species: CategoryList | null;
  date: string | null;
  adultCount: number;
  kidsCount: number;
}

export interface Demo1SearchModalProps {
  isOpen: boolean;
  // 날짜/인원 진입: ['date','personnel']만 렌더. 빠른 상품 찾기 진입: 4개 전부 렌더.
  sections: SearchSection[];
  initialOpen: SearchSection;
  // 모달이 열릴 때마다 이 값으로 내부 상태를 다시 채운다(직전 확정값 유지). "확인" 버튼을
  // 눌러야만 onSubmit으로 부모(HomePage)에 반영된다 — 실시간 반영 아님(사용자 확정).
  initialResult: SearchResult;
  title?: string;
  // 진입 맥락에 따라 하단 확정 버튼 문구를 다르게 표시한다("확인" 기본, "빠른 상품 찾기"는 "검색").
  confirmLabel?: string;
  onClose: () => void;
  onSubmit: (result: SearchResult) => void;
  showKids?: boolean;
}
