import { useMemo } from 'react';
import { showToast } from '@mf-project/ui';
import { IcPointType } from '@mf-project/ui';
import { getPointTypeIconBg } from '@mf-project/ui';
import {
  clearOceanSearch,
  buildOceanSearch,
  useOceanSheetParams,
} from '@/hooks/useOceanSheetParams';
import { useFavoriteState } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';
import { useShare } from '@mf-project/linking';
import useMapStore from '@/store/useMapStore';
import usePostSubmitStore from '@/store/usePostSubmitStore';
import { parseInPolygon } from '@/utils/polygon';
import { useSearchParams } from '@modern-js/runtime/router';
import { getVisibleTabs, normalizePointType } from '@/utils/pointLocationType';
import PointDetailSheetFrame from './PointDetailSheetFrame';
import SpotNaviButton from './SpotNaviButton';
import PostsTab from './tabs/PostsTab';
import useGetMapSpotPolygon from '@/hooks/useGetMapSpotPolygon';

const LOCATION_CATEGORY_LABEL = {
  sea: '바다스팟',
  river: '강스팟',
  dam: '댐스팟',
  reservoir: '저수지스팟',
  fresh: '민물스팟',
  unknown: null,
} as const;

function getLocationCategory(plit: string | null) {
  if (!plit) return null;
  return LOCATION_CATEGORY_LABEL[normalizePointType(plit)] ?? plit;
}

export default function OceanDetailSheet() {
  const { point, pid, pname, ptype, plit, tab, nav } = useOceanSheetParams();
  const [, setSearchParams] = useSearchParams();
  const address = useMapStore((state) => state.selectedSpotAddress);
  const { isFavorite, toggle } = useFavoriteState();
  const { requireLogin } = useRequireLogin();
  const share = useShare({
    onCopied: () => showToast({ message: '링크가 복사되었습니다.' }),
  });

  const isOpen = !!point && ptype === 'spot' && nav === null;

  // 시트가 열릴 때 inPolygon prefetch (스나이핑 모드 진입 시 즉시 사용 가능하도록)
  const { inPolygon, isLoading: isPolygonLoading } = useGetMapSpotPolygon(
    isOpen ? pid : null,
    isOpen ? (point?.lat ?? null) : null,
    isOpen ? (point?.lon ?? null) : null,
  );

  const visibleTabs = useMemo(
    () => getVisibleTabs(normalizePointType(plit)),
    [plit],
  );
  const effectiveTab = visibleTabs.includes(tab) ? tab : visibleTabs[0];

  // 폴리곤 데이터가 없거나 파싱 불가(그릴 수 없음)한 스팟은 게시물작성 진입 차단
  const canRecord = useMemo(
    () => !!inPolygon && parseInPolygon(inPolygon).length > 0,
    [inPolygon],
  );

  const handleClose = () => {
    setSearchParams((prev) => new URLSearchParams(clearOceanSearch(prev)), {
      replace: true,
    });
  };

  const handleFavorite = () => {
    if (!point || !pid) return;
    if (!requireLogin()) return;
    // 즐겨찾기가 곧 관심상품 지역이라 어느 쪽이 바뀌었는지 알려준다
    const wasFavorite = isFavorite('spot', Number(pid));
    toggle('spot', {
      latitude: point.lat,
      longitude: point.lon,
      title: pname ?? undefined,
      address: address ?? undefined,
      entityId: Number(pid),
    })
      .then(() => {
        showToast({
          message: wasFavorite
            ? '관심상품 지역에서 해제하였습니다.'
            : '관심상품 지역에 등록하였습니다.',
        });
      })
      .catch(() => {
        showToast({ message: '잠시 후 다시 시도해 주세요.' });
      });
  };

  const handleRecord = () => {
    if (isPolygonLoading) return;
    if (!canRecord) {
      showToast({
        message:
          '해당 스팟은 현재 게시물을 남길 수 없습니다.\n추후 게시물등록이 가능하도록 지원하겠습니다.',
      });
      return;
    }
    if (!requireLogin()) return;
    if (!point) return;
    // 스나이핑 진입 직전 상태를 캡처 — 등록 완료 후 정확히 여기로 복귀한다.
    usePostSubmitStore.getState().captureEntry(window.location.search);
    setSearchParams(
      (prev) =>
        new URLSearchParams(buildOceanSearch(prev, { nav: 'catchSnipe' })),
      { replace: false },
    );
  };

  const isFav = pid ? isFavorite('spot', Number(pid)) : false;

  return (
    <PointDetailSheetFrame
      isOpen={isOpen}
      onClose={handleClose}
      header={{
        title: '스팟 정보',
        icon: <IcPointType type={plit} size={44} />,
        iconBg: getPointTypeIconBg(plit),
        name: pname ?? '스팟',
        category: getLocationCategory(plit),
        address,
        showShare: true,
        onShare: () =>
          point &&
          share({
            kind: 'point',
            lat: point.lat,
            lng: point.lon,
            ptype: plit ?? ptype ?? undefined,
            title: pname ?? undefined,
          }),
        showFavorite: true,
        isFavoriteActive: isFav,
        onFavorite: handleFavorite,
        showClose: true,
        onClose: handleClose,
        showRecord: true,
        onRecord: handleRecord,
        recordDisabled: isPolygonLoading || !canRecord,
        headerAction: <SpotNaviButton />,
      }}
      footerActions={[]}
    >
      {effectiveTab === 'posts' && (
        <PostsTab
          spotId={pid}
          latitude={point?.lat ?? 0}
          longitude={point?.lon ?? 0}
        />
      )}
    </PointDetailSheetFrame>
  );
}
