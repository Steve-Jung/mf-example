import 'swiper/css';
import useMapStore from '@/store/useMapStore';
import type { MapTabType, MapStoreHook } from '@/store/useMapStore';
import { useNaviStore } from '@mf-project/ui';
import { OCEAN_PARAM_KEYS } from '@/hooks/useOceanSheetParams';
import { useSearchParams } from '@modern-js/runtime/router';
import { Swiper, SwiperSlide } from 'swiper/react';
import { useAuthStore } from '@mf-project/global-state';
import { currentPathForRedirect, useAppNavigate } from '@/utils/app-navigation';
import { showToast } from '@mf-project/ui';
import { syncSwiperTouchLock } from '@/utils/swiperTouchLock';

// 지도 위 각 기능(스팟/게시물/상품/LIVE/매장)의 상세 시트가 쓰는 query key 전체.
// 탭 전환뿐 아니라, 서로 다른 기능의 마커를 클릭할 때도 다른 기능의 키를 반드시 정리해야
// 두 시트가 동시에 열리는 사고를 막을 수 있다 — 각 클러스터 훅의 onPointClick에서도 재사용.
export const ALL_SHEET_KEYS = [
  ...OCEAN_PARAM_KEYS,
  'clog',
  'clogs',
  'clat',
  'clng',
  'clogd',
  'place',
  'blat',
  'blng',
  'ccmt',
  'live',
  'ccname',
  'cclat',
  'cclng',
  'store',
  'tsname',
  'tscmt',
  'tslat',
  'tslng',
  'detail',
  'type1',
  'type2',
] as const;

const TAB_LABELS: Record<MapTabType, string> = {
  spot: '스팟',
  post: '게시물',
  item: '상품',
  live: '라이브',
  store: '매장',
  bookmark: '즐겨찾기',
};

// 'bookmark' 탭은 즐겨찾기 단순화로 인해 비노출 처리 (탭 UI 제거, 기능은 각 상세 시트 별 버튼으로 대체)
const TABS: MapTabType[] = [
  'spot',
  'post',
  'item',
  'live',
  'store' /* , 'bookmark' */,
];

const LOGIN_REQUIRED_TABS: MapTabType[] = [];

interface MapTypeTabsProps {
  /** 노출할 탭 목록. 미지정 시 전체 탭(TABS). demo1의 PlaceMapSurface처럼 상품 탭만
   *  노출하고 싶을 때 좁혀서 넘긴다 — 클러스터/가시성 로직은 activeMapTab에 의존하므로
   *  탭 자체를 완전히 없애기보다 목록만 제한하는 편이 안전하다. */
  tabs?: MapTabType[];
  store?: MapStoreHook;
}

const MapTypeTabs = ({
  tabs = TABS,
  store = useMapStore,
}: MapTypeTabsProps = {}) => {
  const activeMapTab = store((s) => s.activeMapTab);
  const resetNaviData = useNaviStore((s) => s.resetNaviData);
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const navigate = useAppNavigate();

  const handleTabClick = (tab: MapTabType) => {
    const currentMap = searchParams.get('map') ?? 'spot';
    if (currentMap === tab) return;

    if (LOGIN_REQUIRED_TABS.includes(tab) && (!user || !user.id)) {
      showToast({ message: '로그인이 필요한 기능입니다.' });
      navigate(
        `/login?redirect=${encodeURIComponent(currentPathForRedirect())}`,
      );
      return;
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('map', tab);
        ALL_SHEET_KEYS.forEach((k) => next.delete(k));
        return next;
      },
      { replace: false },
    );
    resetNaviData();
  };

  return (
    <Swiper
      slidesPerView="auto"
      spaceBetween={4}
      slidesOffsetBefore={16}
      slidesOffsetAfter={16}
      style={{ width: '100%' }}
      onAfterInit={syncSwiperTouchLock}
      onLock={syncSwiperTouchLock}
      onUnlock={syncSwiperTouchLock}
      onResize={syncSwiperTouchLock}
      onSwiper={(swiper) => {
        // PC 마우스 드래그 끊김 방지:
        // .screen-top-header가 pointer-events:none 이고 .map-tabs-strip만 auto여서
        // 드래그 중 마우스가 strip 밖(네이버 지도 캔버스)으로 벗어나면 지도가
        // pointermove 전파를 차단해 Swiper가 이벤트를 잃어 드래그가 끊긴다.
        //
        // pointerdown 즉시 setPointerCapture → pointermove target이 swiper.el로
        // 고정되어 마우스가 어디로 이동해도 지도의 전파 차단을 우회한다.
        //
        // capture로 인해 pointerup target도 swiper.el이 되어 native click이
        // button까지 도달하지 못하므로, pointerup에서 이동 거리가 5px 미만이면
        // elementFromPoint로 버튼을 찾아 btn.click()으로 직접 트리거한다.
        // 터치(pointerType:'touch')는 브라우저 implicit capture가 이미 동작하므로 제외.
        let sx = 0,
          sy = 0;
        swiper.el.addEventListener('pointerdown', (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          sx = e.clientX;
          sy = e.clientY;
          try {
            swiper.el.setPointerCapture(e.pointerId);
          } catch {}
        });
        swiper.el.addEventListener('pointerup', (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          if (Math.hypot(e.clientX - sx, e.clientY - sy) > 5) return;
          const btn = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLButtonElement>('button.map-type-tab');
          btn?.click();
        });
      }}
    >
      {tabs.map((tab) => (
        <SwiperSlide key={tab} style={{ width: 'auto' }}>
          <button
            className={`map-type-tab${activeMapTab === tab ? ' map-type-tab--active' : ''}`}
            onClick={() => handleTabClick(tab)}
          >
            {TAB_LABELS[tab]}
          </button>
        </SwiperSlide>
      ))}
    </Swiper>
  );
};

export default MapTypeTabs;
