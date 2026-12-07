import { useCallback, useMemo } from 'react';
import { useSearchParams } from '@modern-js/runtime/router';
import type { PostDetailNavigation } from '@mf-project/ui';
import { useNaviStore } from '@mf-project/ui';
import { useOverlayNavigate } from '@mf-project/ui';
import { setStackParam } from '@mf-project/ui';
import { POST_STEP_KEYS } from '@mf-project/ui';
import { buildNaviIntentPatch } from '@mf-project/ui';
import { showToast } from '@mf-project/ui';
import { buildOceanSearch } from '@/hooks/useOceanSheetParams';
import useMapStore from '@/store/useMapStore';
import usePostSubmitStore from '@/store/usePostSubmitStore';
import usePostExcludeStore from '@/store/usePostExcludeStore';
import { useRequireLocation } from '@mf-project/ui';
import useRequireLogin from '@/hooks/useRequireLogin';
import useShareClick from '@/hooks/useShareClick';
import { useShare } from '@mf-project/linking';
import { isShellMode } from '@/utils/app-navigation';

interface UsePostDetailNavParams {
  detailId: number;
  latitude: number;
  longitude: number;
  onClose?: () => void;
  onDeleted?: () => void;
  onModerated?: () => void;
}

/**
 * 공용 게시물 상세(@mf-project/ui)가 호스트에 위임한 동작을 map 기준으로 조립한다.
 * 지도 카메라·ocean URL 스키마를 아는 코드는 전부 여기 남는다.
 */
export function usePostDetailNav({
  detailId,
  latitude,
  longitude,
  onClose,
  onDeleted,
  onModerated,
}: UsePostDetailNavParams): PostDetailNavigation {
  const [, setSearchParams] = useSearchParams();
  const openOverlay = useOverlayNavigate();
  const setLoadingRoute = useNaviStore((s) => s.setLoadingRoute);
  const setSavedCamera = useNaviStore((s) => s.setSavedCamera);
  const map = useMapStore((s) => s.map);
  const addHidden = usePostExcludeStore((s) => s.addHidden);
  const addBlockedUser = usePostExcludeStore((s) => s.addBlockedUser);
  const { requireLocation } = useRequireLocation();
  const { requireLogin, redirectToLogin } = useRequireLogin();
  const { onFindWayClick } = useShareClick(latitude, longitude);
  const share = useShare({
    onCopied: () => showToast({ message: '링크가 복사되었습니다.' }),
  });
  const onShare = useCallback(
    () => share({ kind: 'post', id: detailId, title: '게시물' }),
    [share, detailId],
  );

  const onNaviStart = useCallback(
    async (categoryName?: string) => {
      if (!requireLogin()) return;
      if (!(await requireLocation())) return;
      // 길안내 종료 후 원위치로 돌아가려면 진입 직전 카메라를 저장해둬야 한다
      if (map) {
        const center = map.getCenter();
        setSavedCamera({
          center: { lat: center.y, lng: center.x },
          zoom: map.getZoom(),
        });
      }
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          ['clog', 'clogs', 'clat', 'clng', 'clogd'].forEach((k) =>
            next.delete(k),
          );
          return new URLSearchParams(
            buildOceanSearch(
              next,
              buildNaviIntentPatch({
                lat: latitude,
                lng: longitude,
                ptype: 'post',
                pid: String(detailId),
                pname: categoryName ?? '게시물',
              }),
            ),
          );
        },
        { replace: false },
      );
      setLoadingRoute(true);
    },
    [
      map,
      latitude,
      longitude,
      detailId,
      setSavedCamera,
      setSearchParams,
      setLoadingRoute,
      requireLocation,
      requireLogin,
    ],
  );

  /** "..." 메뉴 - 수정하기: 게시물등록폼을 수정모드(creg=edit&cedit=id)로 연다 */
  const onEdit = useCallback(() => {
    // 수정 완료 후 정확히 여기(게시물 상세)로 복귀하려면 진입 직전 상태를 캡처해야 한다 —
    // 단 더보기 시트 같은 단계 쿼리는 빼야 복귀했을 때 그 시트가 다시 열리지 않는다.
    const entry = new URLSearchParams(window.location.search);
    POST_STEP_KEYS.forEach((key) => entry.delete(key));
    const entrySearch = entry.toString();
    usePostSubmitStore
      .getState()
      .captureEntry(entrySearch ? `?${entrySearch}` : '');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        // clog(및 관련 키)를 지워 PostSheet를 닫아야 한다 — 안 지우면 게시물 상세가
        // "열림" 상태로 남아, 그 안의 지도보기/게시물목록 플로팅 CTA가 수정 화면 위에서도
        // 계속 노출된다(PostSheet.tsx의 POST_KEYS와 동일 목록).
        // 더보기 시트 등 상세 위에 쌓였던 단계 쿼리도 같이 지운다 — 남으면 수정 화면 위에
        // 그 시트가 그대로 떠 있는다.
        [
          'clog',
          'clogs',
          'clat',
          'clng',
          'clogd',
          'mz',
          ...POST_STEP_KEYS,
        ].forEach((k) => next.delete(k));
        return new URLSearchParams(
          buildOceanSearch(next, { creg: 'edit', cedit: String(detailId) }),
        );
      },
      // 더보기 시트가 열린 엔트리를 덮어써야 수정 화면에서 뒤로갈 때 그 시트가 되살아나지 않는다
      { replace: true },
    );
  }, [detailId, setSearchParams]);

  const onOpenComments = useCallback(() => {
    openOverlay((prev) => {
      const next = new URLSearchParams(prev);
      next.set('ccmt', String(detailId));
      return next;
    });
  }, [detailId, openOverlay]);

  const onOpenCompany = useCallback(
    (type: 'type1' | 'type2', idx: number) => {
      if (isShellMode()) {
        // 같은 라우터 안에서 type1/type2 쿼리만 바꿔야 한다 — ItemDetailModalMount가 이 쿼리로
        // 상세를 열고, 이미 열려 있으면 모달을 새로 띄우지 않고 내용만 교체한다(배타 슬롯).
        // 하드 이동(window.location)은 존재하지 않는 /demo1/detail을 거쳐 404가 잠깐 보인다.
        openOverlay((prev) => {
          const next = new URLSearchParams(prev);
          next.delete('type1');
          next.delete('type2');
          next.set(type, String(idx));
          return next;
        });
        return;
      }
      // standalone(demo2 단독 개발 서버)에는 상세 모달이 없어 demo1 서비스로 실제 이동한다.
      window.open(
        `${process.env.MODERN_PUBLIC_DEMO1_URL}?${type}=${idx}`,
        '_blank',
      );
    },
    [setSearchParams],
  );

  // 스택 키는 항상 쿼리 끝으로 밀려야 게시물 상세 위에 쌓인다
  const onOpenCategory = useCallback(
    (id: number) => {
      openOverlay((prev) => setStackParam(prev, 'category', String(id)));
    },
    [openOverlay],
  );

  return useMemo(
    () => ({
      onNaviStart,
      onEdit,
      onShare,
      onFindWay: onFindWayClick,
      onOpenComments,
      onOpenCompany,
      onOpenCategory,
      onRequireLogin: redirectToLogin,
      onClose,
      onDeleted,
      onModerated,
      onHidden: addHidden,
      onBlocked: addBlockedUser,
    }),
    [
      onNaviStart,
      onEdit,
      onShare,
      onFindWayClick,
      onOpenComments,
      onOpenCompany,
      onOpenCategory,
      redirectToLogin,
      onClose,
      onDeleted,
      onModerated,
      addHidden,
      addBlockedUser,
    ],
  );
}

export default usePostDetailNav;
