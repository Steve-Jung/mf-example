import { useNaviStore } from '@mf-project/ui';
import useMapStore from '@/store/useMapStore';
import IcRoute from '@/components/icon/IcRoute';
import {
  useOceanSheetParams,
  buildOceanSearch,
} from '@/hooks/useOceanSheetParams';
import { useRequireLocation } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';
import { useSearchParams } from '@modern-js/runtime/router';

export function useSpotNaviAction() {
  const { point, ptype, nav } = useOceanSheetParams();
  const [, setSearchParams] = useSearchParams();
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);
  const setSavedCamera = useNaviStore((s) => s.setSavedCamera);
  const map = useMapStore((s) => s.map);
  const { requireLocation } = useRequireLocation();
  const { requireLogin } = useRequireLogin();

  const isVisible = !!point && ptype === 'spot' && nav === null;

  const onClick = async () => {
    if (!point) return;
    if (!requireLogin()) return;
    if (!(await requireLocation())) return;
    if (map) {
      const center = map.getCenter();
      setSavedCamera({
        center: { lat: center.y, lng: center.x },
        zoom: map.getZoom(),
      });
    }
    setSearchParams(
      (prev) =>
        new URLSearchParams(buildOceanSearch(prev, { nav: 'routePreview' })),
      { replace: false },
    );
    setLoadingRoute(true);
  };

  return {
    isVisible,
    label: '길안내',
    onClick,
  };
}

/**
 * 컴팩트 길안내 버튼 — 스팟 정보 헤더 우측 슬롯용.
 * Figma 963:7909 기준: 50×60px 수직 배치, 아이콘(24×24) + "길안내" 텍스트(13px/500/#555).
 */
export default function SpotNaviButton() {
  const action = useSpotNaviAction();

  if (!action.isVisible) return null;

  return (
    <button
      type="button"
      onClick={action.onClick}
      className="flex flex-col items-center justify-center gap-1 rounded-[4px] bg-white px-2"
      style={{ width: '50px', height: '60px' }}
      aria-label="길안내"
    >
      <IcRoute width={24} height={24} />
      <span className="text-[13px] font-medium leading-none text-[#555555]">
        {action.label}
      </span>
    </button>
  );
}
