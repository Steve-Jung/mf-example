import { useNaviStore } from '@mf-project/ui';
import { useSearchParams } from '@modern-js/runtime/router';
import {
  useOceanSheetParams,
  buildOceanSearch,
} from '@/hooks/useOceanSheetParams';
import { useMyLocation } from '@/hooks/useMyLocation';
import { useAppNavigate, isShellMode } from '@/utils/app-navigation';
import { APP_NAV_HEIGHT } from '@mf-project/ui';
import { IcSpinner } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import { ROUTE_PREVIEW_OVERLAY_ID } from '@/constants/routePreview';

const formatDistance = (m: number) =>
  m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;

const formatDuration = (ms: number) => {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin}분`;
  const h = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  return min > 0 ? `${h}시간 ${min}분` : `${h}시간`;
};

const formatPrice = (won: number) => `${won.toLocaleString()}원`;

export default function RoutePreviewOverlay() {
  const { point, pname, nav } = useOceanSheetParams();
  const [, setSearchParams] = useSearchParams();

  // 경로 조회·store 갱신은 useNaviRoute 가 단독으로 담당한다 — 여기선 결과만 표시한다.
  const isLoadingRoute = useNaviStore((s) => s.isLoadingRoute);
  const routeSummary = useNaviStore((s) => s.routeSummary);

  const { isLocationReady } = useMyLocation();
  const navigate = useAppNavigate();

  if (nav !== 'routePreview') return null;

  const destination =
    point && pname ? { lat: point.lat, lon: point.lon, name: pname } : null;

  const handleConfirm = () => {
    setSearchParams(
      (prev) =>
        new URLSearchParams(buildOceanSearch(prev, { nav: 'parkingList' })),
      { replace: false },
    );
  };

  const handleCancel = () => {
    navigate(-1);
  };

  const bottomPad = isShellMode()
    ? `calc(${APP_NAV_HEIGHT}px + env(safe-area-inset-bottom) + 16px)`
    : '24px';

  const loadingLabel = !isLocationReady
    ? '내 위치를 확인하고 있어요'
    : '경로를 계산하고 있어요';
  const showSummary = isLocationReady && !isLoadingRoute && !!routeSummary;

  return (
    // useRoutePolyline 이 이 요소의 높이를 실측해 fitBounds 하단 여백으로 쓴다
    <div
      id={ROUTE_PREVIEW_OVERLAY_ID}
      className="pointer-events-none absolute bottom-0 left-0 right-0 z-[50] px-4"
      style={{ paddingBottom: bottomPad }}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-[361px] rounded-2xl bg-white shadow-lg">
        {/* 헤더 — 목적지 */}
        <div className="flex items-start gap-x-2 pl-6 pr-5 pt-6 pb-3">
          <div className="flex min-w-0 flex-1 flex-col gap-y-1">
            <span className="text-[12px] font-semibold leading-[14px] text-[#AAAAAA]">
              목적지
            </span>
            <span className="truncate text-[18px] font-bold leading-[21px] text-[#363636]">
              {destination?.name ?? ''}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="길안내 취소"
            className="-mr-1 shrink-0 p-1"
          >
            <IcClose width={18} height={22} fill="#1A1A1A" />
          </button>
        </div>

        {/* 요약 — 로딩 중에도 높이를 유지해 카드가 튀지 않게 한다 */}
        <div className="flex min-h-[72px] flex-col justify-center gap-y-2 px-6 py-3">
          {showSummary ? (
            <>
              {/* 좁아지면 통행료가 다음 줄로 내려가 오른쪽에 붙는다 */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="whitespace-nowrap text-[19px] font-bold leading-[23px] text-[#363636]">
                  {formatDistance(routeSummary.distance)}
                </span>
                <span className="whitespace-nowrap text-[14px] font-semibold leading-[17px] text-[#6433DF]">
                  {formatDuration(routeSummary.duration)}
                </span>
                {/* 한 줄에 같이 놓일 땐 우측 정렬, 줄이 갈리면 아랫줄 좌측에 붙는다 */}
                {routeSummary.tollFare > 0 && (
                  <span className="ml-auto whitespace-nowrap text-[14px] font-medium leading-[17px] text-[#767676] max-[319px]:ml-0 max-[319px]:w-full">
                    통행료 {formatPrice(routeSummary.tollFare)}
                  </span>
                )}
              </div>
              {/* 한 줄에 안 들어가는 폭에서는 가운뎃점을 버리고 유종별로 줄을 나눈다 */}
              <div className="flex flex-row items-center gap-x-1 text-[14px] font-normal leading-[17px] text-[#AAAAAA] max-[319px]:flex-col max-[319px]:items-start max-[319px]:gap-y-0.5">
                <span className="whitespace-nowrap">
                  휘발유 {formatPrice(routeSummary.fuelPriceGasoline)}
                </span>
                <span aria-hidden className="max-[319px]:hidden">
                  ·
                </span>
                <span className="whitespace-nowrap">
                  경유 {formatPrice(routeSummary.fuelPriceDiesel)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-x-2">
              <IcSpinner
                width={24}
                height={24}
                stroke="#6433DF"
                className="shrink-0"
              />
              <span className="text-[14px] font-medium leading-[17px] text-[#767676]">
                {loadingLabel}
              </span>
            </div>
          )}
        </div>

        {/* 하단 버튼 — 확인이 취소(100px)보다 좁아지는 폭에서는 세로로 쌓는다(취소 위, 확인 아래) */}
        <div className="flex gap-2 px-4 pt-3 pb-4 max-[271px]:flex-col">
          <button
            type="button"
            onClick={handleCancel}
            className="h-[48px] w-[100px] shrink-0 rounded-[4px] bg-[#F3F3F3] text-[15px] font-semibold text-[#363636] max-[271px]:w-full"
          >
            취소
          </button>
          {/* 경로가 확정되기 전엔 진행할 수 없다 — 위치 확인 중·경로 계산 중 모두 비활성화 */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!showSummary}
            className="h-[48px] flex-1 rounded-[4px] bg-[#32008C] text-[15px] font-semibold text-white transition-opacity duration-150 disabled:opacity-60 max-[271px]:w-full max-[271px]:flex-none"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
