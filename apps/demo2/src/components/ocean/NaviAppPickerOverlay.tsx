import { useEffect, useState } from 'react';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import { useMyLocation } from '@/hooks/useMyLocation';
import { useDeviceClass } from '@/hooks/useDeviceClass';
import { useAppNavigate } from '@/utils/app-navigation';
import { openNaviApp } from '@mf-project/ui';
import { IcClose } from '@mf-project/ui';
import { SHEET_EASE } from '@/constants/sheetMotion';
import { SHEET_OPEN_MS } from '@/constants/sheetMotion';
import { SHEET_CLOSE_MS } from '@/constants/sheetMotion';
import { scheduleSheetEnter } from '@/constants/sheetMotion';
import { PostFrameOverlay as FrameOverlay } from '@mf-project/ui';
import { PostMenuRow as MenuRow } from '@mf-project/ui';
import IcNaverMap from '@/components/icon/IcNaverMap';
import IcKakaoMap from '@/components/icon/IcKakaoMap';
import IcTmap from '@/components/icon/IcTmap';

const SHEET_TITLE = '길안내 앱 선택';

export default function NaviAppPickerOverlay() {
  const { naviDest, point, pname, nav } = useOceanSheetParams();
  const navigate = useAppNavigate();
  const { latitude, longitude, isLocationReady, source } = useMyLocation();
  // 태블릿은 화면이 PC만큼 넓지만 앱 스킴은 폰처럼 열린다 — 폭이 아니라 기기 종류로 갈라야 한다
  const deviceClass = useDeviceClass();
  const [visible, setVisible] = useState(false);

  // 진입 시 닫힌 프레임이 페인트된 다음에 visible=true → CSS transition 트리거.
  // 뒤로가기로 닫히면 dismiss()를 거치지 않으므로 여기서 되돌려야 다음 진입에 열림 전환이 다시 돈다.
  useEffect(() => {
    if (nav !== 'naviAppPicker') {
      setVisible(false);
      return;
    }
    return scheduleSheetEnter(() => setVisible(true));
  }, [nav]);

  if (nav !== 'naviAppPicker') return null;

  const dest =
    naviDest ??
    (point && pname ? { lat: point.lat, lon: point.lon, name: pname } : null);

  if (!dest) return null;

  const origin =
    isLocationReady && source !== 'fallback'
      ? { lat: latitude, lon: longitude, name: '내 위치' }
      : null;

  const dismiss = () => {
    if (nav !== 'naviAppPicker') return; // 이중 POP 가드
    setVisible(false);
    setTimeout(() => navigate(-1), SHEET_CLOSE_MS);
  };

  const handleSelect = (provider: 'naver' | 'kakao' | 'tmap') => {
    openNaviApp(
      provider,
      { lat: dest.lat, lon: dest.lon, name: dest.name },
      origin,
    );
    dismiss();
  };

  const apps = [
    { provider: 'naver' as const, label: '네이버지도', Icon: IcNaverMap },
    { provider: 'kakao' as const, label: '카카오맵', Icon: IcKakaoMap },
    // T맵은 웹 길찾기 URL이 없어 앱 스킴을 열 수 있는 폰·태블릿에서만 노출한다
    ...(deviceClass === 'desktop'
      ? []
      : [{ provider: 'tmap' as const, label: '티맵', Icon: IcTmap }]),
  ];

  return (
    <FrameOverlay zIndex={200}>
      {/* 딤 */}
      <div
        aria-hidden="true"
        onClick={dismiss}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          zIndex: 200,
          opacity: visible ? 1 : 0,
          transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      />
      {/* 시트 */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={SHEET_TITLE}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          background: '#fff',
          borderRadius: '12px 12px 0 0',
          zIndex: 201,
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transition: `transform ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      >
        <div className="flex h-[58px] shrink-0 items-center justify-between px-[20px]">
          <strong className="text-[16px] font-bold text-[#363636]">
            {SHEET_TITLE}
          </strong>
          <button
            type="button"
            onClick={dismiss}
            aria-label="닫기"
            className="flex items-center justify-center"
          >
            <IcClose width={18} height={22} fill="#1A1A1A" />
          </button>
        </div>

        {/* Tailwind 임의값 calc()는 +/- 앞뒤 공백이 없으면 무효라 safe-area 보정이 통째로 사라진다 */}
        <div
          className="px-6 pt-3"
          style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
        >
          {deviceClass === 'phone' ? (
            <div className="flex justify-center gap-x-2">
              {apps.map((app) => (
                <button
                  key={app.provider}
                  type="button"
                  onClick={() => handleSelect(app.provider)}
                  className="flex h-[110px] max-w-[110px] flex-1 flex-col items-center justify-center gap-y-[10px] rounded-[8px] bg-[#F8F8F8] active:bg-[#F0F0F0]"
                >
                  <app.Icon size={48} />
                  <span className="text-[14px] font-semibold leading-[17px] text-[#555555]">
                    {app.label}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            apps.map((app, index) => (
              <MenuRow
                key={app.provider}
                icon={<app.Icon size={22} />}
                label={app.label}
                onClick={() => handleSelect(app.provider)}
                showDivider={index < apps.length - 1}
              />
            ))
          )}
        </div>
      </div>
    </FrameOverlay>
  );
}
