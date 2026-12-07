import usePostSubmitStore, {
  MIN_EDIT_PENDING_MS,
} from '@/store/usePostSubmitStore';
import {
  getSearchPostsBySpot,
  getSearchMap,
} from '@/utils/apis/search';
import { KOREA_NATIONWIDE_BOUNDS } from '@/utils/mapUtils';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

// 서버 60초 캐시 + 배치(5분→8분 반복) 반영 지연을 감안한 저빈도 간격. 스팟 모달 경유
// 등록과 상단 게시물탭 경유 등록 모두 동일한 타이밍을 쓴다 — 기존 80초 상한 폴링이 실제
// 배치 주기에 비해 턱없이 짧았던 것이 이번 재설계의 출발점이었다.
const POLL_INTERVAL_MS = 75_000;
// createdAt 절대 기준이 아니라 "이번 방문(폴링 세션)"당 상한 — 새로고침/재진입으로 훅이
// 다시 마운트되면, 미확인 등록중이 남아있는 한 새 세션으로 다시 15분간 폴링을 재개한다.
const SESSION_CAP_MS = 15 * 60 * 1000;
// 상단 게시물탭(스팟 없는 등록) pending 확인용 — useGetSearchMap.ts와 동일한 전국 bbox.
const NATIONWIDE_LIMIT = 10000;

/**
 * sessionStorage(usePostSubmitStore.pendingPosts) 기반 서버 반영 확인 폴링.
 *
 * 지도 레이아웃 레벨에 1회 마운트되어, "등록중" 항목이 있을 때만 동작한다. pending은
 * 등록 경로에 따라 두 갈래로 나뉘고, 매 틱마다 함께 처리한다:
 *  - spot-scoped(spotId 있음, 스팟 모달 "게시물작성" 경유): 가벼운
 *    /search/posts-by-spot(스팟 단위)으로 확인.
 *  - point-less(spotId === '', 상단 게시물탭 "게시물 등록" 경유): 질의할 스팟이
 *    없으므로 /search/map/posts(전국 일괄)를 백그라운드로 조회해 내 pending id가
 *    포함됐는지만 확인한다. 이 응답은 화면에 렌더링 중인 지도 마커 목록(useMergedMapPosts가
 *    관리)에는 절대 주입하지 않는다 — 순수 확인용이며, 기존 마커 무간섭 원칙을 그대로 지킨다.
 *
 * 서버 반영이 확인되면 해당 pending을 완전히 지우지 않고 confirmed로만 표시한다(=
 * markPendingPostConfirmed) — 지도 마커 목록(전국 일괄 조회)은 기존 마커 무간섭
 * 원칙상 이 시점에 같이 새로고침되지 않으므로, 여기서 곧바로 지우면 그 마커가 실제
 * serverLogs에 반영될 때까지 잠깐 사라지는 공백이 생긴다. confirmed 표시만으로 지도
 * 오버레이는 "등록중" 스타일만 벗고 계속 같은 자리에 남고, 완전 삭제는
 * useMergedMapPosts의 dedup(지도 자체 전국 조회 serverIds 기준)에서만 이뤄진다.
 * spot-scoped는 스팟 상세 리스트 캐시(react-query)도 최신 결과로 갱신한다. 확인 안 된
 * (미확정) 등록중이 하나도 없으면 타이머 자체를 돌리지 않고, 이번 방문에서 15분이 지나면
 * 폴링만 멈춘다(마커·store는 유지 — 다음 방문에서 재개).
 */
const usePendingPostPolling = () => {
  const pendingPosts = usePostSubmitStore((s) => s.pendingPosts);
  const markPendingPostConfirmed = usePostSubmitStore(
    (s) => s.markPendingPostConfirmed,
  );
  const queryClient = useQueryClient();

  const pendingRef = useRef(pendingPosts);
  pendingRef.current = pendingPosts;

  const sessionStartRef = useRef<number | null>(null);

  // confirmed된 항목은 더 이상 폴링 대상이 아니다 — 재확인 요청을 낭비하지 않는다.
  const hasUnconfirmedPending = pendingPosts.some((p) => !p.confirmed);

  useEffect(() => {
    if (!hasUnconfirmedPending) {
      sessionStartRef.current = null;
      return;
    }
    if (sessionStartRef.current == null) {
      sessionStartRef.current = Date.now();
    }

    let cancelled = false;

    const checkSpotScoped = async () => {
      const unconfirmed = pendingRef.current.filter((p) => !p.confirmed);
      const spotIds = Array.from(
        new Set(
          unconfirmed.map((p) => p.spotId).filter((id) => id !== ''),
        ),
      );

      await Promise.all(
        spotIds.map(async (spotId) => {
          try {
            // staleTime: 0 — 매 틱마다 반드시 서버에 실제로 물어봐야 하므로 캐시로
            // 스킵되면 안 된다. 같은 queryKey를 쓰는 useGetPostsBySpot의
            // 캐시도 이 결과로 함께 갱신된다(스팟 상세 리스트가 열려 있으면 같이 반영).
            const result = await queryClient.fetchQuery({
              queryKey: ['searchPostsBySpot', spotId],
              queryFn: () => getSearchPostsBySpot(spotId),
              staleTime: 0,
            });
            if (!result || cancelled) return;

            const confirmedIds = new Set(
              (result.result ?? []).map((item) => item.id),
            );
            const pendingForSpot = unconfirmed.filter(
              (p) => p.spotId === spotId,
            );
            const anyConfirmed = pendingForSpot.some((p) =>
              confirmedIds.has(p.item.id),
            );

            if (anyConfirmed) {
              // 수정(mode='edit')은 id가 애초부터 검색 결과에 있으므로(수정 전 데이터) id
              // 존재만으로 확정 처리하면 "수정중" 표시가 나타나자마자 사라진다 — 최소 유지
              // 시간을 강제한다.
              pendingForSpot.forEach((p) => {
                if (!confirmedIds.has(p.item.id)) return;
                if (
                  p.mode === 'edit' &&
                  Date.now() - (p.startedAt ?? 0) < MIN_EDIT_PENDING_MS
                ) {
                  return;
                }
                markPendingPostConfirmed(spotId, p.item.id);
              });
              // fetchQuery가 이미 같은 queryKey의 캐시를 result로 채웠으므로 별도
              // setQueryData가 필요 없다.
            }
          } catch {
            // 무시하고 다음 주기에 재시도
          }
        }),
      );
    };

    const checkPointless = async () => {
      const pointlessPending = pendingRef.current.filter(
        (p) => p.spotId === '' && !p.confirmed,
      );
      if (pointlessPending.length === 0) return;

      try {
        const params = new URLSearchParams({
          top: KOREA_NATIONWIDE_BOUNDS.top.toString(),
          left: KOREA_NATIONWIDE_BOUNDS.left.toString(),
          bottom: KOREA_NATIONWIDE_BOUNDS.bottom.toString(),
          right: KOREA_NATIONWIDE_BOUNDS.right.toString(),
          limit: NATIONWIDE_LIMIT.toString(),
        });
        // 지도 마커가 구독하는 MAP_SEARCH_POSTS_QUERY_KEY와는 별개 키를 쓴다 —
        // 이 폴링 결과가 렌더 중인 마커 목록에 섞이면 안 된다(기존 마커 무간섭 원칙).
        // staleTime: 0으로 매 틱 실제 재조회.
        const result = await queryClient.fetchQuery({
          queryKey: ['pendingPostPollNationwide'],
          queryFn: () => getSearchMap(params),
          staleTime: 0,
        });
        if (!result || cancelled) return;

        // 렌더링 중인 지도 마커 목록에는 주입하지 않는다 — confirmed 표시 판단에만 사용.
        const confirmedIds = new Set(
          (result.result ?? []).map((item) => item.id),
        );
        pointlessPending.forEach((p) => {
          if (!confirmedIds.has(p.item.id)) return;
          if (
            p.mode === 'edit' &&
            Date.now() - (p.startedAt ?? 0) < MIN_EDIT_PENDING_MS
          ) {
            return;
          }
          markPendingPostConfirmed('', p.item.id);
        });
      } catch {
        // 무시하고 다음 주기에 재시도
      }
    };

    const checkOnce = async () => {
      if (cancelled) return;
      const sessionStart = sessionStartRef.current;
      if (sessionStart != null && Date.now() - sessionStart > SESSION_CAP_MS) {
        return; // 이번 방문 상한 초과 — 폴링만 중단, 마커/store는 그대로 유지
      }

      await Promise.all([checkSpotScoped(), checkPointless()]);
    };

    checkOnce();
    const timer = window.setInterval(checkOnce, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hasUnconfirmedPending, queryClient, markPendingPostConfirmed]);
};

export default usePendingPostPolling;
