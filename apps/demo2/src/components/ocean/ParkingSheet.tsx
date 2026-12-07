import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from '@modern-js/runtime/router';
import SheetFragment from '@/components/common/SheetFragment';
import { SheetDragGuard } from '@/components/common/SheetFragment';
import { SNAP_ANIM_MS } from '@/components/common/SheetFragment';
import { useNaviStore } from '@mf-project/ui';
import {
  useOceanSheetParams,
  buildOceanSearch,
} from '@/hooks/useOceanSheetParams';
import { useAppNavigate } from '@/utils/app-navigation';
import {
  fetchParkingReal,
  PARKING_SEARCH_RADIUS_M,
} from '@/features/navi/providers/parking/real';
import { PARKING_SNAP_TOP_PX } from '@/constants/parkingSheet';
import { IcSpinner } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import IcParking from '@/components/icon/IcParking';

const formatDistance = (m: number) =>
  m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;

export default function ParkingSheet() {
  const { point, pname, nav } = useOceanSheetParams();
  const navigate = useAppNavigate();
  const [, setSearchParams] = useSearchParams();

  // 경로 조회·store 갱신은 useNaviRoute 가 단독으로 담당한다 — 여기선 주차장 목록만 다룬다.
  const parkings = useNaviStore((s) => s.parkings);
  const isLoadingParking = useNaviStore((s) => s.isLoadingParking);
  const isLoadingRoute = useNaviStore((s) => s.isLoadingRoute);
  const selectedParkingId = useNaviStore((s) => s.selectedParkingId);
  const setParkings = useNaviStore((s) => s.setParkings);
  const setLoadingParking = useNaviStore((s) => s.setLoadingParking);
  const setSelectedParkingId = useNaviStore((s) => s.setSelectedParkingId);

  const isOpen = nav === 'parkingList';

  // 주차장 단계를 벗어나면(경로 미리보기로 뒤로가기 등) 선택을 목적지로 되돌린다 —
  // 그 이전 단계에는 주차장이라는 개념 자체가 없다. 앱 선택은 이어지는 단계라 유지.
  useEffect(() => {
    if (nav !== 'parkingList' && nav !== 'naviAppPicker') {
      setSelectedParkingId(null);
    }
  }, [nav, setSelectedParkingId]);

  // nav=parkingList 진입 시 주차장 데이터 fetch — point가 바뀌면(queryKey) 자동 재조회.
  const parkingQuery = useQuery({
    queryKey: ['parking', point?.lat, point?.lon],
    queryFn: () =>
      fetchParkingReal(point!.lat, point!.lon, PARKING_SEARCH_RADIUS_M),
    enabled: nav === 'parkingList' && !!point,
    staleTime: 5 * 60 * 1000,
  });
  // nav 를 deps 에 넣어야 캐시 히트(staleTime 내 재진입)로 값이 그대로일 때도 재실행된다
  useEffect(() => {
    if (nav !== 'parkingList') return;
    if (parkingQuery.isFetching) {
      setLoadingParking(true);
      return;
    }
    if (parkingQuery.data) {
      setParkings(parkingQuery.data);
      setLoadingParking(false);
    } else if (parkingQuery.isError) {
      setLoadingParking(false);
    }
  }, [nav, parkingQuery.data, parkingQuery.isFetching, parkingQuery.isError]);

  const handleClose = () => {
    if (nav !== 'parkingList') return;
    navigate(-1);
  };

  // 반오픈 스냅에서는 시트가 mobileSnapTopPx 만큼 아래로 밀려 그만큼이 화면 밖으로 나간다 —
  // 보이는 영역만큼만 잡아야 스크롤 끝이 실제 화면 하단과 일치한다.
  const [isFull, setIsFull] = useState(false);
  // react-modal-sheet가 onSnap을 애니메이션 시작 "전"에 동기 호출해, isFull(레이아웃
  // 트리거) 즉시 반영 시 relayout이 스냅 트랜지션과 겹쳐 끊겨 보인다 — 트랜지션 시간만큼 지연.
  const isFullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleSnap = useCallback((snapIndex: number) => {
    if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    isFullTimerRef.current = setTimeout(() => {
      setIsFull(snapIndex === 2);
    }, SNAP_ANIM_MS);
  }, []);
  useEffect(() => {
    if (!isOpen) {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
      setIsFull(false);
    }
  }, [isOpen]);
  useEffect(() => {
    return () => {
      if (isFullTimerRef.current) clearTimeout(isFullTimerRef.current);
    };
  }, []);

  const contentHeight = isFull
    ? '100%'
    : `calc(100% - ${PARKING_SNAP_TOP_PX}px)`;

  const handleOpenNavi = (dest: { lat: number; lon: number; name: string }) => {
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: 'naviAppPicker',
            ndest: `${dest.lat},${dest.lon}`,
            ndname: dest.name,
          }),
        ),
      { replace: false },
    );
  };

  // 상단 카드의 "안내 시작"은 카드에 표시된 목적지로만 진행한다 — 주차장으로 가려면 각 행의
  // "안내"를 쓴다. 표시와 진행 대상을 일치시켜 어디로 안내되는지 헷갈리지 않게 한다.
  const naviTarget =
    point && pname ? { lat: point.lat, lon: point.lon, name: pname } : null;

  const headerSlot = (
    <div className="flex items-center gap-x-2 bg-white pl-6 pr-[22px] pt-2 pb-3">
      <h3 className="min-w-0 flex-1 truncate text-[18px] font-bold leading-[21px] text-[#363636]">
        인근 주차장
      </h3>
      <SheetDragGuard>
        <button
          type="button"
          onClick={handleClose}
          aria-label="길안내 취소"
          className="-mr-1 shrink-0 p-1"
        >
          <IcClose width={18} height={22} fill="#1A1A1A" />
        </button>
      </SheetDragGuard>
    </div>
  );

  return (
    <SheetFragment
      mobileSnap
      mobileSnapTopPx={PARKING_SNAP_TOP_PX}
      headerSlot={headerSlot}
      sheetProps={{
        isOpen,
        onClose: handleClose,
        // full = snapIndex 2 (mobileSnap: [0, -PARKING_SNAP_TOP_PX, 1])
        onSnap: handleSnap,
        style: { maxWidth: '100%', margin: '0' },
      }}
      // Sheet 내장 scroller는 잠그고 아래 flex-1 영역만 스크롤.
      contentProps={{ scrollStyle: { overflow: 'hidden' } }}
    >
      <div
        style={{
          height: contentHeight,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-y-2 px-6 pb-[60px] pt-3">
            {/* 목적지 카드 — 항상 원래 목적지를 보여준다. 본문 클릭 시 선택을 목적지로 되돌린다 */}
            {pname && point && (
              <div
                className={`flex items-center gap-x-3 rounded-[4px] px-4 py-3 transition-colors ${
                  selectedParkingId === null ? 'bg-[#EEF3FF]' : 'bg-[#F5F7FA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedParkingId(null)}
                  disabled={isLoadingRoute}
                  className="flex min-w-0 flex-1 flex-col gap-y-1 text-left disabled:opacity-50"
                >
                  <span className="text-[12px] font-semibold leading-[14px] text-[#AAAAAA]">
                    목적지
                  </span>
                  <span className="truncate text-[18px] font-bold leading-[21px] text-[#363636]">
                    {pname}
                  </span>
                </button>
                {naviTarget && (
                  <button
                    type="button"
                    onClick={() => handleOpenNavi(naviTarget)}
                    disabled={isLoadingRoute}
                    className="shrink-0 rounded-[4px] bg-[#32008C] px-3 py-3 text-[14px] font-semibold leading-[17px] text-white transition-opacity disabled:opacity-50"
                  >
                    안내 시작
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-y-4 pt-1">
              {isLoadingParking ? (
                <div className="flex items-center justify-center gap-x-2 py-6">
                  <IcSpinner
                    width={18}
                    height={18}
                    stroke="#6433DF"
                    className="shrink-0"
                  />
                  <span className="text-[13px] text-[#AAAAAA]">
                    주차장 검색 중...
                  </span>
                </div>
              ) : parkings.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#AAAAAA]">
                  인근 주차장 정보가 없습니다.
                </p>
              ) : (
                parkings.map((p) => {
                  const isSelected = p.id === selectedParkingId;
                  // 경로 재계산은 선택된 주차장에서만 일어나므로 그 행 안에서 진행 상태를 보여준다
                  const isCalculating = isSelected && isLoadingRoute;
                  return (
                    // 행 본문(선택)과 "안내"(바로 진행)는 형제 버튼으로 분리한다 — 중첩 button 은 무효
                    <div
                      key={p.id}
                      className={`flex items-center gap-x-2 rounded-[4px] transition-colors ${
                        isSelected ? 'bg-[#EEF3FF]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedParkingId(p.id)}
                        disabled={isLoadingRoute}
                        className="flex min-w-0 flex-1 items-center gap-x-4 text-left disabled:opacity-50"
                      >
                        {/* 두 아이콘을 겹쳐두고 opacity 로 교차시킨다 — 자리 이동 없이 부드럽게 바뀐다 */}
                        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] bg-[#F5F7FA]">
                          <span
                            className={`absolute transition-opacity duration-200 ${
                              isCalculating ? 'opacity-100' : 'opacity-0'
                            }`}
                          >
                            <IcSpinner
                              width={22}
                              height={22}
                              stroke="#6433DF"
                            />
                          </span>
                          <span
                            className={`absolute transition-opacity duration-200 ${
                              isCalculating ? 'opacity-0' : 'opacity-100'
                            }`}
                          >
                            <IcParking width={22} height={22} />
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-y-1">
                          <span className="truncate text-[15px] font-semibold leading-[18px] text-[#363636]">
                            {p.name}
                          </span>
                          {/* 계산 중엔 거리 자리를 진행 문구가 대신한다 — 둘을 겹쳐 교차 페이드 */}
                          <span className="relative block h-4 w-full">
                            <span
                              className={`absolute inset-0 truncate text-[13px] font-normal leading-[16px] text-[#6433DF] transition-opacity duration-200 ${
                                isCalculating ? 'opacity-100' : 'opacity-0'
                              }`}
                            >
                              경로를 계산하고 있어요
                            </span>
                            <span
                              className={`absolute inset-0 truncate text-[13px] font-normal leading-[16px] text-[#767676] transition-opacity duration-200 ${
                                isCalculating ? 'opacity-0' : 'opacity-100'
                              }`}
                            >
                              {formatDistance(p.distanceM)}
                              {p.isFree ? ' · 무료' : ''}
                            </span>
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenNavi({
                            lat: p.lat,
                            lon: p.lon,
                            name: p.name,
                          })
                        }
                        disabled={isLoadingRoute}
                        className="shrink-0 px-1 text-[14px] font-semibold leading-[17px] text-[#6433DF] transition-opacity disabled:opacity-50"
                      >
                        안내
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </SheetFragment>
  );
}
