/** PR #3364 — ITS 연동 LIVE 정보 목록 응답 스키마 (its-api-support.dto.ts 기준) */
export interface ItsLiveInfo {
  /** 도로 구간 ID */
  roadSectionId?: string;
  /** 위도 */
  latitude?: number;
  /** 경도 */
  longitude?: number;
  /** LIVE 해상도 */
  liveResolution?: string;
  /** 파일 생성 시간 */
  fileCreateTime?: string | null;
  /**
   * LIVE 유형
   * 1: 실시간 스트리밍(HLS)
   * 2: 동영상(MP4)
   * 3: 정지영상
   * 4: 실시간 스트리밍(HTTPS)(HLS) ← 클라이언트에서 사용
   * 5: 동영상(HTTPS)(MP4)
   */
  liveType?: number;
  /** LIVE 포맷 (e.g. 'HLS') */
  liveFormat?: string;
  /** LIVE 설치 위치명 */
  liveName?: string;
  /** HLS 스트리밍 URL — liveType=4 요청 시 HTTPS URL */
  liveUrl?: string;
}

export interface LiveInfosResult {
  coordType?: number;
  count?: number;
  liveInfos?: ItsLiveInfo[];
}

export interface LiveInfoOutput {
  resultCode?: string;
  resultMsg?: string;
  data?: LiveInfosResult | null;
}

/** /search/map/live 응답을 마커·상세 시트가 쓰는 형태로 정규화한 뷰모델 */
export interface LiveItem {
  id: number;
  title: string;
  latitude?: number;
  longitude?: number;
  /** 재생 방식 판별에 필요 — 원본값 그대로 유지한다 */
  streamType?: string;
  streamUrl?: string;
  /** 영상 위에 항상 깔리는 우선 이미지 */
  posterUrl?: string;
  /** 재생 불가·실패 시 외부 브라우저로 여는 대상 */
  externalUrl?: string;
  /** 민물 / 해변 / 섬·장소 */
  category?: string;
}

/** shell BFF(`/api/live/stream`)가 재생 직전에 발급해주는 실제 재생 대상 */
export interface LiveStreamResponse {
  kind: 'hls' | 'youtube' | 'image' | 'none';
  url?: string;
  poster?: string;
}
