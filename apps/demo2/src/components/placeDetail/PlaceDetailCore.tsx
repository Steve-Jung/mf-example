import { useEffect, useState } from 'react';
import { IcPointType } from '@mf-project/ui';
import PlaceType1Card from './components/PlaceType1Card';
import PlaceReportCard from './components/PlaceReportCard';
import { PlaceListFadeInStyle } from './components/PlaceListFadeIn';
import { PlaceListFadeInItem } from './components/PlaceListFadeIn';
import SheetNaviButton from '@/components/common/SheetNaviButton';
import PointDetailSheetFrame from './components/PointDetailSheetFrame';
import PlaceStateNotice from './components/PlaceStateNotice';
import type { PlaceDetailCoreProps, PlaceItemCard } from './types';

// apps/demo2/src/components/item/ItemSheet.tsx에서 이식 — 지도 인스턴스(useMapStore/
// itemCluster.selectPoint)·카메라 팬(panZoomAboveOceanSheet)·URL 상태(searchParams)는
// 전부 호스트(demo2의 PlaceMapContent, demo1의 detail/page.tsx)가 소유한다. 이 컴포넌트는
// "장소 정보 시트"의 순수 UI+데이터 조회만 담당한다(item-detail의 ItemDetailCore와 동일 철학).
//
// 게시물 목록은 별도 조회 없이 /cmm/places 응답의 reports_list를 그대로 쓴다.
type PlaceTab = 'posts' | 'type1';

// 탭 콘텐츠가 늦게 붙어도 처음부터 재생되려면 transition이 아니라
// animation이어야 하고, 소비처가 key로 재마운트해야 한다.

const PLACE_TABS: Array<{ key: PlaceTab; label: string }> = [
  { key: 'posts', label: '게시물' },
  { key: 'type1', label: '상품' },
];

const GRID_COLS_CLASS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

function itemId(item: PlaceItemCard): number | undefined {
  return item.item_type === 'P' ? item.type2_idx : item.type1_idx;
}

export default function PlaceDetailCore({
  isOpen,
  port,
  placeState,
  favorite,
  nav,
}: PlaceDetailCoreProps) {
  const [activeTab, setActiveTab] = useState<PlaceTab>('type1');

  useEffect(() => {
    if (!isOpen) setActiveTab('type1');
  }, [isOpen]);

  const placeTabs = (
    <div className="px-6">
      <div
        className={`grid ${GRID_COLS_CLASS[PLACE_TABS.length] ?? 'grid-cols-4'} overflow-hidden rounded-[4px] border border-[#EEEEEE]`}
      >
        {PLACE_TABS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`flex h-[38px] items-center justify-center border-l border-[#EEEEEE] bg-white px-3 text-[15px] font-medium tracking-[-0.3px] transition-colors first:border-l-0 ${
                isActive
                  ? 'text-[#363636]'
                  : 'text-[#CCCCCC] hover:text-[#767676]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <PointDetailSheetFrame
      isOpen={isOpen}
      onClose={nav.onClose}
      header={{
        title: '장소 정보',
        icon: <IcPointType type="place" size={44} />,
        iconBg: '#F3F6FB',
        name: port?.place_name ?? '장소',
        category: '장소',
        address: null,
        showFavorite: !!favorite,
        isFavoriteActive: favorite?.isFavorite,
        onFavorite: favorite?.onToggle,
        showClose: true,
        headerAction:
          nav.onStartNavi && port ? (
            <SheetNaviButton
              onClick={() =>
                nav.onStartNavi?.({
                  lat: port.place_lat,
                  lng: port.place_lng,
                  name: port.place_name,
                })
              }
            />
          ) : undefined,
      }}
      tabs={placeTabs}
      scrollResetKey={activeTab}
    >
      <PlaceListFadeInStyle />
      <div key={activeTab} className="place-tab-panel">
        {activeTab === 'posts' &&
          (!port ? (
            <PlaceListFadeInItem index={0}>
              <PlaceStateNotice state={placeState} />
            </PlaceListFadeInItem>
          ) : port.reports_list.length === 0 ? (
            <PlaceListFadeInItem index={0}>
              <div className="flex items-center justify-center py-[40px]">
                <p className="text-[14px] text-[#767676]">
                  등록된 게시물이 없습니다
                </p>
              </div>
            </PlaceListFadeInItem>
          ) : (
            <div className="flex flex-col pt-[10px] pb-[10px]">
              {port.reports_list.map((item, idx) => (
                <PlaceListFadeInItem key={item.report_idx} index={idx}>
                  {idx > 0 && <div className="mx-6 h-px bg-[#F3F3F3]" />}
                  <PlaceReportCard
                    item={item}
                    onSelect={() => nav.onSelectReport(item)}
                  />
                </PlaceListFadeInItem>
              ))}
            </div>
          ))}
        {activeTab === 'type1' &&
          (!port ? (
            <PlaceListFadeInItem index={0}>
              <PlaceStateNotice state={placeState} />
            </PlaceListFadeInItem>
          ) : port.item_list.length === 0 ? (
            <PlaceListFadeInItem index={0}>
              <div className="flex items-center justify-center py-[40px]">
                <p className="text-[14px] text-[#767676]">
                  등록된 상품이 없습니다
                </p>
              </div>
            </PlaceListFadeInItem>
          ) : (
            <div className="flex flex-col pt-[10px] pb-[10px]">
              {port.item_list.map((item, idx) => (
                <PlaceListFadeInItem
                  key={`${item.item_type}-${itemId(item)}`}
                  index={idx}
                >
                  {idx > 0 && <div className="mx-6 h-px bg-[#F3F3F3]" />}
                  <PlaceType1Card
                    item={item}
                    onSelect={() => nav.onSelectItem(item)}
                  />
                </PlaceListFadeInItem>
              ))}
            </div>
          ))}
      </div>
    </PointDetailSheetFrame>
  );
}
