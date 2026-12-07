/**
 * 게시물 등록 입력 폼 모달 컨테이너.
 *
 * 제출 버튼을 누르면 즉시 이 시트를 닫고 실제 URL 라우트인 완료 페이지
 * (/demo2/post/complete, routes/post/complete/page.tsx)로 이동한다.
 * 이 컴포넌트는 지도 레이아웃 레벨에 상시 마운트되어 있어(NaverMapContent 형제) 라우트
 * 이동으로 언마운트되지 않으므로, 이미지 업로드·createPost mutation은 여기서 그대로
 * 이어서 실행되고 진행 상태만 usePostSubmitStore를 통해 완료 페이지에 전달된다.
 *
 * 진입 조건: 스나이핑 확인(nav=catchSnipe + Confirm) 후
 *   URL에 snipe=lat,lon 과 creg=form 이 함께 저장되어 있다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from '@modern-js/runtime/router';
import { useAuthStore } from '@mf-project/global-state';
import { buildOceanSearch } from '@/hooks/useOceanSheetParams';
import { useOceanSheetParams } from '@/hooks/useOceanSheetParams';
import useMapStore from '@/store/useMapStore';
import usePostSubmitStore from '@/store/usePostSubmitStore';
import { useCreatePost } from '@/hooks/useCreatePost';
import { useUpdatePost } from '@/hooks/usePostMutations';
import { useGetPostDetail } from '@mf-project/ui';
import { mapBaitToInput } from '@/types/post';
import { fileToWebp } from '@/utils/imageUtils';
import { uploadImages } from '@/utils/imageUtils';
import {
  getReverseGeoCode,
  type ReverseGeoCodeInfo,
} from '@/utils/apis/address';
import { shootWeather } from '@/utils/apis/weatherForecast';
import {
  useAppNavigate,
  useEscapeToShellNavigate,
} from '@/utils/app-navigation';
import type { SearchPostsBySpotItem } from '@/types/map';
import SheetFragment, {
  SheetDragGuard,
} from '@/components/common/SheetFragment';
import BackArrowIcon from './BackArrowIcon';
import PostInputForm from './PostInputForm';
import type { PostFormData } from './PostInputForm';
import type { PhotoItem } from './types';

const FADE_MS = 260;

/** 크기(cm) — 서버 categorySize는 Float라 소수점을 그대로 보낸다. 유한수가 아니면 아예 보내지 않는다. */
const toCategorySize = (raw: string): number | undefined => {
  const parsed = parseFloat(raw);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

/** 마릿수 — 정수만 */
const toCategoryCount = (raw: string): number | undefined => {
  const parsed = parseInt(raw, 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

export default function PostCreateModal() {
  const { creg, snipe, pname, plit, pid, fsearch, cedit } =
    useOceanSheetParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useAppNavigate();
  const escapeToShell = useEscapeToShellNavigate();

  // 지도 밖(마이페이지 등)에서 수정 진입한 경우 — 진입 직전 캡처가 없으므로 URL이 복귀지를 싣는다
  const cret = searchParams.get('cret');
  useEffect(() => {
    if (!cret) return;
    usePostSubmitStore.getState().captureEntry('', cret);
  }, [cret]);
  const address = useMapStore((s) => s.selectedSpotAddress);
  const { createPost } = useCreatePost();
  const { updatePost } = useUpdatePost();

  const mode: 'create' | 'edit' = creg === 'edit' ? 'edit' : 'create';
  const editPostId = mode === 'edit' && cedit ? Number(cedit) : undefined;
  const { data: editDetailData } = useGetPostDetail(editPostId);
  const editPost = editDetailData?.post;

  // 확정된 좌표(등록=스나이핑 좌표, 수정=기존 게시물 좌표)의 reverseGeoCode 결과 — 서버가
  // address/seaNameDetail/spotName/spotNameDetail/spotBoundaryId를
  // 등록/수정 payload에 함께 요구한다(누락 시 catchDate와 별개로 위치 관련 필드가 비어
  // 서버 로직이 어긋날 수 있음). 지도 클릭 시점에만 채워지는
  // useMapStore.selectedSpotAddress(핀 드래그·"어디서나 등록" 경로에서 stale/빈 값)에
  // 의존하지 않고, 폼이 실제로 다루는 좌표를 기준으로 직접 재조회한다.
  const geoLat = mode === 'edit' ? editPost?.latitude : snipe?.lat;
  const geoLon = mode === 'edit' ? editPost?.longitude : snipe?.lon;
  const geoQuery = useQuery({
    queryKey: ['reverseGeoCode', geoLat, geoLon],
    queryFn: () => getReverseGeoCode(geoLat as number, geoLon as number),
    enabled: geoLat != null && geoLon != null,
  });
  const geo: ReverseGeoCodeInfo = geoQuery.data ?? {};

  // 수정 진입 시 폼 프리필 — 조회가 비동기라 처음엔 undefined, 로드 완료 시 1회만 반영된다
  // (usePostForm의 initializedRef 가드). 사진은 기존 서버 이미지를 'existing'으로 채운다.
  const initialForm: PostFormData | undefined = useMemo(() => {
    if (mode !== 'edit' || !editPost) return undefined;
    const photos: PhotoItem[] = [
      editPost.mainImage,
      ...(editPost.images ?? []),
    ]
      .filter((url): url is string => !!url)
      .map((url) => ({ kind: 'existing', url }) as const);

    const baitCategory = editPost.lureKind
      ? '옵션 A'
      : editPost.liveBaitKind
        ? '옵션 B'
        : editPost.pasteBait
          ? '옵션 C'
          : null;
    const baitDetail =
      editPost.lureKind ??
      editPost.liveBaitKind ??
      editPost.pasteBait ??
      null;

    return {
      photos,
      category: editPost.category
        ? {
            id: editPost.category.id,
            title: editPost.category.title,
            targetCategoryImage: editPost.category.targetCategoryImage,
          }
        : null,
      catchMethod: editPost.catchMethodType ?? null,
      baitCategory,
      baitDetail,
      lureColor: editPost.lureColor ?? null,
      sizeInCm:
        editPost.categorySize != null ? String(editPost.categorySize) : '',
      countInCategory:
        editPost.categoryCount != null ? String(editPost.categoryCount) : '',
      note: editPost.note ?? '',
    };
  }, [mode, editPost]);

  // 카테고리검색 오버레이 열림 여부를 로컬 state가 아니라 URL(fsearch)로 관리한다 — 로컬
  // state였을 때는 (1) 브라우저 뒤로가기가 이 state를 몰라서 검색만 안 닫히고 폼 전체가
  // 닫혀버렸고, (2) 모달이 닫혔다 다시 열려도 컴포넌트가 계속 마운트 상태라 값이 그대로
  // 남아 재진입 시 폼 대신 검색 화면이 먼저 뜨는 문제가 있었다.
  const searchOpen = fsearch;
  const handleSearchOpenChange = (open: boolean) => {
    if (open) {
      setSearchParams(
        (prev) => new URLSearchParams(buildOceanSearch(prev, { fsearch: '1' })),
        { replace: false },
      );
    } else {
      // 실제 브라우저 뒤로가기와 동일하게 한 칸 pop — 검색을 열 때 push한 엔트리를 그대로
      // 되돌린다. replace로 fsearch만 지우면 "닫기 버튼 클릭 후 뒤로가기"가 화면 변화 없이
      // 한 번 헛눌리는 불일치가 생긴다.
      navigate(-1);
    }
  };

  // 게시물 등록하기 버튼의 실제 fixed 포탈 타깃 — SheetFragment.tsx의 layerRef와 동일한 패턴.
  const [submitPortalEl, setSubmitPortalEl] = useState<HTMLDivElement | null>(
    null,
  );
  const submitPortalRef = useCallback((el: HTMLDivElement | null) => {
    if (el) setSubmitPortalEl(el);
  }, []);

  // handleSubmit 재진입 방지 — 폼 자체엔 disabled 게이트가 없어(기존 create 플로우도 동일)
  // 연타/이중 트리거 시 mutation이 중복 실행되는 것을 막는다.
  const submittingRef = useRef(false);

  // 마운트 시점(=최초 렌더)에 이미 creg=form/edit이 URL에 박혀있으면 정상 플로우(스나이핑
  // 확인 후 마운트된 채로 세팅, 또는 "..." 메뉴 수정하기 클릭)가 아니라 URL 직접 접근/
  // 새로고침(또는 이전 세션에 남은 stale param)이다 — 딱 1회만 플로우 param을 벗기고 진입
  // 컨텍스트로 되돌린다(point 있으면 스팟 모달이, 없으면 지도가 자연히 남는다).
  // CatchSnipeOverlay.tsx의 동일 가드 참고.
  //
  // isDirectAccessBlocking은 이 "최초 1회 바운스"가 끝날 때까지만 isOpen을 억제하는 state다
  // (ref가 아니라 state인 이유: 바운스 완료 후에도 값이 갱신돼 이후의 정상적인 재진입까지
  // 영구히 막아버리면 안 된다 — 과거 실제로 stale creg=edit이 남은 채 새로고침한 세션에서
  // "수정하기"를 클릭해도 폼이 영영 안 열리는 회귀가 있었다).
  const initialCregRef = useRef(creg);
  const wasDirectAccess =
    initialCregRef.current === 'form' || initialCregRef.current === 'edit';
  const [isDirectAccessBlocking, setIsDirectAccessBlocking] =
    useState(wasDirectAccess);
  useEffect(() => {
    if (!wasDirectAccess) return;
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: null,
            creg: null,
            snipe: null,
            cedit: null,
          }),
        ),
      { replace: true },
    );
    setIsDirectAccessBlocking(false);
    // 마운트 1회만 검사 — 정상 플로우 중 creg 변경엔 반응하지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isOpen =
    (creg === 'form' || (creg === 'edit' && !!cedit)) &&
    !isDirectAccessBlocking;

  /**
   * 모달 닫기(취소/뒤로가기) — 진입 직전 캡처된 returnSearch가 있으면 그대로 복귀(가장
   * 정확), 없으면(예: 캡처 없이 URL 직접 진입한 예외 상황) 기존 파라미터 제거 방식으로
   * 폴백한다.
   */
  const handleClose = () => {
    const capturedPath = usePostSubmitStore.getState().returnPathname;
    // 지도 밖에서 진입했으면 그 화면으로 돌려보내야 한다 — 지도에 남으면 길을 잃는다
    if (capturedPath) {
      usePostSubmitStore.getState().captureEntry('');
      escapeToShell(capturedPath, { replace: true });
      return;
    }
    const capturedReturn = usePostSubmitStore.getState().returnSearch;
    if (capturedReturn) {
      // 문자열을 그대로 넘기면 이 앱 라우터에서 "완전 교체"가 아니라 기존 파라미터와
      // 병합되는 것으로 확인됐다(creg/cedit처럼 새 값에 없는 키가 안 지워짐) — 이
      // 코드베이스의 다른 모든 setSearchParams 호출과 동일하게 항상 함수형으로 새
      // URLSearchParams를 만들어 넘긴다.
      setSearchParams(() => new URLSearchParams(capturedReturn), {
        replace: true,
      });
      // 취소(뒤로가기)로 플로우를 완전히 벗어났으므로 캡처해둔 복귀 목적지도 비운다.
      usePostSubmitStore.getState().captureEntry('');
      return;
    }
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: null,
            creg: null,
            snipe: null,
            fsearch: null,
            cedit: null,
          }),
        ),
      { replace: true },
    );
  };

  /** 뒤로가기(폼 헤더) — handleClose 와 동일 */
  const handleBack = handleClose;

  /**
   * 위치 수정 클릭 → 스나이핑 모드로 돌아감 (수정 모드에서는 지원하지 않음).
   * replace:true — CatchSnipeOverlay.handleConfirm과 동일하게 폼(creg=form)은 중간 기술
   * 상태일 뿐이라 별도 히스토리 항목으로 쌓지 않는다. push였다면 재확정 후 제출까지 전부
   * replace로만 진행돼 이 폼 엔트리가 스택에 남고, 완료 페이지에서 뒤로가기 시 진입
   * 지점이 아니라 이 등록 폼으로 돌아가버린다.
   */
  const handleLocationEdit = () => {
    setSearchParams(
      (prev) =>
        new URLSearchParams(
          buildOceanSearch(prev, {
            nav: 'catchSnipe',
            creg: null,
            snipe: null,
          }),
        ),
      { replace: true },
    );
  };

  /**
   * 폼 제출 → 완료 페이지(/demo2/post/complete)로 replace 이동.
   * 이 컴포넌트는 언마운트되지 않으므로 이미지 업로드 → createPost/updatePost
   * mutation은 그대로 백그라운드에서 이어서 실행되고, 진행 상태는 usePostSubmitStore로
   * 전달된다.
   *
   * 히스토리에 절대 의존하지 않는다(navigate(-1) 금지) — replace로 폼 엔트리를 완료 페이지로
   * 그대로 치환하고, "돌아갈 목적지"는 스나이핑/수정폼 진입 직전에 이미 캡처돼 store에
   * 들어있다(returnSearch — captureEntry). 이 컴포넌트(계속 마운트 상태) 자신이 3초 뒤 그
   * 주소로 직접(replace) 복귀시킨다(아래 submitPhase useEffect). 실패 시에도 성공과 동일하게
   * 이 returnSearch(진입 전 목적지 — 게시물 상세/스팟 모달 등)로 복귀한다.
   */
  const handleSubmit = async (data: PostFormData) => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    // 성공 시 복귀 대상(returnSearch)은 스나이핑/수정폼 진입 직전에 이미 캡처돼
    // store에 들어있다(captureEntry — OceanDetailSheet.handleRecord,
    // PostTabActionButton.handleClick, PostRecordModal.handleEdit).
    // 여기서 재구성하지 않는다 — 진입 경로마다 다른 파라미터 집합(point/pid 계열 vs
    // clog/clat/clng/mz 계열)을 전부 알아야 하는 재구성 방식은 취약했다.
    usePostSubmitStore.getState().startSubmit(mode);
    // useAppNavigate(withBase)를 쓴다 — shell 호스트(basename '/')에선 '/demo2'을 붙이고,
    // standalone(basename '/demo2')에선 그대로 둔다. raw navigate로 '/post/complete'를
    // 넘기면 shell에서 '/demo2' 접두사가 빠져 404가 났었다.
    navigate('/post/complete', { replace: true });
    // navigate(path)만으로는 기존 검색 파라미터(creg=edit&cedit=... 등)가 그대로 남는 것으로
    // 확인됐다 — 완료 페이지 진입과 동시에 명시적으로 비워서, 그 아래 깔린 등록/수정폼
    // 시트(isOpen이 creg 기준이라 검색어가 안 지워지면 절대 안 닫힘)가 완료 화면 뒤에서
    // 계속 열려있는 채로 남지 않게 한다. pathname 이동과 분리해 한 박자 쉬고 적용(다른
    // navigate+setSearchParams 조합과 동일한 이유).
    setTimeout(() => {
      setSearchParams(() => new URLSearchParams(), { replace: true });
    }, 100);

    try {
      // 1) 사진 — 신규 선택분(kind='new')만 webp 변환 후 업로드하고, 수정 진입 시 이미
      // 서버에 있던 사진(kind='existing')은 URL을 그대로 유지한다. 사용자가 그리드에서
      // 정렬/삭제한 순서를 그대로 보존해 병합한 뒤 첫 장을 mainImage, 나머지를 images로 분리.
      let mainImage: string | undefined;
      let images: string[] | undefined;

      if (data.photos.length > 0) {
        const newFiles = data.photos
          .filter(
            (p): p is Extract<PhotoItem, { kind: 'new' }> => p.kind === 'new',
          )
          .map((p) => p.file);
        const webpFiles = await Promise.all(
          newFiles.map(async (f) => {
            try {
              return await fileToWebp(f);
            } catch {
              return f;
            }
          }),
        );
        const uploadedUrls =
          webpFiles.length > 0 ? await uploadImages(webpFiles) : [];
        let uploadedIdx = 0;
        const orderedUrls = data.photos.map((p) =>
          p.kind === 'existing' ? p.url : uploadedUrls[uploadedIdx++],
        );
        const [first, ...rest] = orderedUrls;
        mainImage = first;
        if (rest.length > 0) images = rest;
      }

      // 2) 상품기법·미끼 → CreatePostInput/UpdatePostInput 공용 필드 매핑
      const baitFields =
        data.baitCategory && data.baitDetail
          ? mapBaitToInput(data.baitCategory, data.baitDetail)
          : {};

      const listBaitFields: Pick<
        SearchPostsBySpotItem,
        'lureKind' | 'liveBaitKind' | 'pasteBaitEtc'
      > =
        data.baitCategory === '옵션 A'
          ? { lureKind: data.baitDetail ?? undefined }
          : data.baitCategory === '옵션 B'
            ? { liveBaitKind: data.baitDetail ?? undefined }
            : data.baitCategory === '옵션 C'
              ? { pasteBaitEtc: data.baitDetail ?? undefined }
              : {};

      const nowIso = new Date().toISOString();

      if (mode === 'edit' && editPostId) {
        // 수정 — 위치 좌표 자체는 이번 범위에서 변경 대상이 아니지만, 서버가 catchDate와
        // address 계열 필드를 수정 payload에도 요구한다(누락 시 catchDate 미기재로 서버
        // reevaluatePreCoin이 500 에러를 낸다 — 실측 확인). 기존 게시물 값을 그대로 재전송하고,
        // spotBoundaryId처럼 상세 조회에 없는 필드만 geo(reverseGeoCode 재조회)로
        // 보충한다.
        const updated = await updatePost(editPostId, {
          userId: useAuthStore.getState().user?.id,
          categoryId: data.category?.id,
          catchMethodType: data.catchMethod ?? undefined,
          ...baitFields,
          lureColor:
            data.baitCategory === '옵션 A'
              ? (data.lureColor ?? undefined)
              : undefined,
          categorySize: toCategorySize(data.sizeInCm),
          categoryCount: toCategoryCount(data.countInCategory),
          note: data.note || undefined,
          mainImage,
          images,
          catchDate: editPost?.catchDate
            ? String(editPost.catchDate)
            : nowIso,
          address: editPost?.address ?? geo.address ?? undefined,
          seaNameDetail:
            editPost?.seaNameDetail ?? geo.seaNameDetail ?? undefined,
          spotName:
            editPost?.spotName ?? geo.spotName ?? undefined,
          spotNameDetail:
            editPost?.spotNameDetail ??
            geo.spotNameDetail ??
            undefined,
          spotBoundaryId: geo.spotBoundaryId ?? undefined,
        });

        // 수정도 등록과 동일한 배치 반영 지연(5~8분) 대상이라, 동일한 pending 오버레이
        // 인프라를 mode='edit'로 재사용한다 — 지도 마커·스팟 리스트가 "(수정중)"으로
        // 표시하고, usePendingPostPolling이 배치 반영을 확인하면 정리한다.
        if (updated?.id) {
          const optimisticItem: SearchPostsBySpotItem = {
            id: updated.id,
            mainImage: mainImage ?? editPost?.mainImage ?? '',
            createdAt: editPost?.createdAt
              ? String(editPost.createdAt)
              : nowIso,
            catchDate: editPost?.catchDate
              ? String(editPost.catchDate)
              : nowIso,
            address: editPost?.address ?? '',
            smallAddress: editPost?.smallAddress ?? '',
            spotName: editPost?.spotName ?? undefined,
            userId: useAuthStore.getState().user?.id,
            userNickName: useAuthStore.getState().user?.nickName ?? '',
            userProfileImage: useAuthStore.getState().user?.profileImage,
            latitude: editPost?.latitude,
            longitude: editPost?.longitude,
            categoryTitle: data.category?.title,
            categorySize: toCategorySize(data.sizeInCm),
            catchMethodType: data.catchMethod ?? undefined,
            ...listBaitFields,
          };
          usePostSubmitStore
            .getState()
            .addPendingPost(pid ?? '', optimisticItem, 'edit');
        }
      } else {
        // 2-1) 날씨 "샷" — 백엔드가 이 저장 시각과 곧이어 생성되는 게시물을 매칭하므로
        // createPost보다 반드시 먼저 완료돼야 한다(병렬 호출 시 요청 도착 순서가
        // 뒤바뀌면 매칭이 깨질 수 있어 순차 실행). 부가 기능이라 실패해도 등록 자체는
        // 막지 않는다. 등록 전용 — 수정은 위치가 바뀌지 않으므로 호출하지 않는다.
        if (snipe?.lat != null && snipe?.lon != null) {
          try {
            await shootWeather(snipe.lat, snipe.lon);
          } catch (err) {
            console.error('[PostCreateModal] shootWeather error:', err);
          }
        }

        // 3) mutation 호출
        // userId: 리졸버가 요청 본인 여부를 판별하는 데 사용 — 없으면 UnauthorizedException(레거시
        // legacy app post-write-complete-button.tsx도 mutate 직전 동일하게 주입)
        const created = await createPost({
          userId: useAuthStore.getState().user?.id,
          latitude: snipe?.lat,
          longitude: snipe?.lon,
          address: geo.address ?? address ?? undefined,
          seaNameDetail: geo.seaNameDetail ?? undefined,
          spotName: geo.spotName ?? pname ?? undefined,
          spotNameDetail: geo.spotNameDetail ?? undefined,
          spotBoundaryId: geo.spotBoundaryId ?? undefined,
          locationType: plit ?? undefined,
          categoryId: data.category?.id,
          catchMethodType: data.catchMethod ?? undefined,
          ...baitFields,
          lureColor:
            data.baitCategory === '옵션 A'
              ? (data.lureColor ?? undefined)
              : undefined,
          categorySize: toCategorySize(data.sizeInCm),
          categoryCount: toCategoryCount(data.countInCategory),
          note: data.note || undefined,
          catchDate: nowIso,
          mainImage,
          images,
        });

        // 3-1) 서버 mutation은 우리가 보낸 pid가 아니라 스나이핑 좌표를 자체 폴리곤 매칭으로
        // spotBoundaryId를 결정한다(findOneByCoordinate) — 클라이언트 폴리곤 판정과
        // 미세하게 달라 이 스팟으로 매칭 안 되는 경우, 검색 API를 아무리 재조회해도 영원히
        // 안 보일 수 있다. 그래서 서버 확인을 기다리지 않고, 방금 등록한 내용을 store의
        // pendingPosts에 넣는다 — react-query 캐시에는 직접 손대지 않고
        // useGetPostsBySpot이 렌더 시점에 서버 응답과 merge하므로, 모달을 몇 번을
        // 닫았다 열어 자연 refetch가 일어나도(react-query 기본 동작) 서버가 실제로 확인해줄
        // 때까지 "등록중" 항목이 사라지지 않는다.
        //
        // pid는 스팟 모달 "게시물작성" 경유(경계 안) 등록에만 있고, 상단 게시물탭 "게시물
        // 등록" 경유(스팟 없는 어디서나 등록)에는 없다 — pid 유무로 pending 추가를 막으면
        // 상단 게시물탭 등록 건은 지도 임시 마커도, 스팟 리스트 항목도 전혀 생기지 않는다.
        // 그래서 pid 없이도(created.id만 있으면) 항상 추가하고, spotId 자리에는
        // pid ?? ''(빈 문자열 sentinel — 실제 스팟 id와 겹치지 않음)를 쓴다. 지도 오버레이
        // (useMergedMapPosts)는 spotId를 보지 않고 좌표만 보므로 두 경로 모두
        // 동일하게 지도에 뜬다. 스팟 상세 리스트(useGetPostsBySpot)는 실제
        // spotId로만 매칭하므로 빈 문자열 pending은 자연히 어떤 리스트에도 안 뜬다.
        if (created?.id) {
          const optimisticItem: SearchPostsBySpotItem = {
            id: created.id,
            mainImage: mainImage ?? '',
            createdAt: nowIso,
            catchDate: nowIso,
            address: address ?? '',
            smallAddress: address ?? '',
            spotName: pname ?? undefined,
            userId: useAuthStore.getState().user?.id,
            userNickName: useAuthStore.getState().user?.nickName ?? '',
            userProfileImage: useAuthStore.getState().user?.profileImage,
            latitude: snipe?.lat,
            longitude: snipe?.lon,
            categoryTitle: data.category?.title,
            categorySize: toCategorySize(data.sizeInCm),
            catchMethodType: data.catchMethod ?? undefined,
            ...listBaitFields,
          };
          usePostSubmitStore
            .getState()
            .addPendingPost(pid ?? '', optimisticItem, 'create');
        }
      }

      // 4) 지도 마커·스팟 상세 리스트 모두 위 addPendingPost(오버레이)로 즉시 반영된다.
      // 서버 검색 인덱스 확인은 usePendingPostPolling(지도 레이아웃 레벨 상시 마운트)이
      // sessionStorage의 pendingPosts를 보고 백그라운드에서 이어서 처리한다(스팟 모달
      // 경유·상단 게시물탭 경유 모두 동일 타이밍) — /search/map/posts(전국 일괄) 강제
      // 재조회는 하지 않는다(기존 마커 무간섭 원칙).

      // 5) 업로드+등록/수정이 실제로는 매우 빨리 끝나 로딩 인디케이터가 너무 짧게 스쳐
      // 지나간다 — 체감상 자연스럽도록 2초 더 유지한 뒤 성공 화면으로 전환한다(데이터
      // 반영 자체는 위 폴링이 별도로 보장하므로 이 지연과는 무관).
      await new Promise((resolve) => setTimeout(resolve, 2000));

      usePostSubmitStore.getState().succeedSubmit();
    } catch (err) {
      console.error('[PostCreateModal] submit error:', err);
      // 서버가 "이미 검수(audit) 완료된 게시물은 수정 불가" 비즈니스 룰로 거부하는 경우 —
      // 몇 번을 다시 시도해도 항상 거부되는 영구적 상태라 일반 "다시 시도해 주세요"
      // 문구는 오해를 준다(사용자가 재시도만 반복하게 됨).
      const graphQLMessage = (
        err as { graphQLErrors?: Array<{ message?: string }> }
      )?.graphQLErrors?.[0]?.message;
      const isAuditLocked =
        mode === 'edit' && graphQLMessage?.includes('audit status');
      // 실패도 성공과 동일하게 완료 페이지(이미 그 위에 있음)에서 사유를 보여주고 3초 뒤
      // 자동 복귀한다(아래 submitPhase==='error' 이펙트가 전담) — 이 자리에서 바로
      // navigate하면 사용자가 실패 사실을 못 보고 화면만 훅 바뀐 것처럼 느껴진다.
      // 실패 사유(audit-lock 여부)와 무관하게 항상 진입 전 목적지(returnSearch — 게시물
      // 상세/스팟 모달 등)로 복귀하고 캡처도 함께 비운다(성공 플로우와 동일하게 통일).
      usePostSubmitStore
        .getState()
        .failSubmit(
          isAuditLocked
            ? '이미 검수가 완료된 게시물은 더 이상 수정할 수 없습니다.'
            : mode === 'edit'
              ? '게시물 수정에 실패했습니다. 다시 시도해 주세요.'
              : '게시물 등록에 실패했습니다. 다시 시도해 주세요.',
          usePostSubmitStore.getState().returnSearch,
          true,
        );
    } finally {
      submittingRef.current = false;
    }
  };

  // 완료 페이지가 3초간 성공/실패 화면을 보여준 뒤 fallback으로 자동 복귀. 완료 페이지
  // (routes/post/complete/page.tsx)는 복귀 시점에 언마운트되는 컴포넌트라 그쪽에서
  // navigate를 시도하면 타이밍이 꼬일 수 있어, 계속 마운트돼 있는 이 컴포넌트가 소유한다.
  // pathname 이동과 search 복원을 분리하는 이유는 catch 블록의 주석과 동일.
  //
  // 대기 중(3초 이내) 사용자가 직접 뒤로가기 등으로 완료 페이지를 벗어나면(pathname 변경)
  // 이 타이머를 취소하고 제출 상태만 정리한다 — 취소하지 않으면 3초 뒤 이 타이머가 그
  // 시점의 현재 위치에 강제 navigate를 쏴서 사용자가 그사이 이동한 곳을 덮어써버린다.
  const scheduleAutoReturn = useCallback(
    (fallbackSearch: string, clearsEntry: boolean) => {
      const startPathname = window.location.pathname;
      const timer = setTimeout(() => {
        const cleanup = () => {
          usePostSubmitStore.getState().resetSubmit();
          // 진입 캡처는 이번 복귀에서 소비 완료 — 다음 진입 때 새로 캡처되므로 비워둔다.
          if (clearsEntry) usePostSubmitStore.getState().captureEntry('');
        };
        if (window.location.pathname !== startPathname) {
          cleanup();
          return;
        }
        // 지도 밖에서 진입한 플로우는 지도 홈이 아니라 그 화면으로 복귀한다
        const capturedPath = usePostSubmitStore.getState().returnPathname;
        if (capturedPath) {
          escapeToShell(capturedPath, { replace: true });
          cleanup();
          return;
        }
        navigate('/', { replace: true });
        setTimeout(() => {
          // 문자열을 그대로 넘기면 creg/cedit 등 기존 파라미터가 안 지워지고 병합된다 —
          // 함수형으로 새 URLSearchParams를 만들어 완전히 교체한다.
          setSearchParams(() => new URLSearchParams(fallbackSearch), {
            replace: true,
          });
          cleanup();
        }, 100);
      }, 3000);
      return () => clearTimeout(timer);
    },
    [navigate, setSearchParams, escapeToShell],
  );

  const submitPhase = usePostSubmitStore((s) => s.phase);
  const returnSearch = usePostSubmitStore((s) => s.returnSearch);
  useEffect(() => {
    if (submitPhase !== 'success') return;
    return scheduleAutoReturn(returnSearch, true);
  }, [submitPhase, returnSearch, scheduleAutoReturn]);

  const errorFallbackSearch = usePostSubmitStore(
    (s) => s.errorFallbackSearch,
  );
  const errorClearsEntry = usePostSubmitStore((s) => s.errorClearsEntry);
  useEffect(() => {
    if (submitPhase !== 'error') return;
    return scheduleAutoReturn(errorFallbackSearch, errorClearsEntry);
  }, [submitPhase, errorFallbackSearch, errorClearsEntry, scheduleAutoReturn]);

  // 스나이핑 확정 좌표 → GPS 표시 문자열 (신규 등록 전용 — 수정은 좌표를 바꾸지 않는다)
  const locationGps = snipe
    ? `GPS ${snipe.lat.toFixed(5)}°N, ${snipe.lon.toFixed(5)}°E · 위치 확정됨`
    : undefined;

  // 수정 모드에서는 스나이핑/맵스토어 값 대신 기존 게시물의 위치 정보를 그대로 표시하고,
  // 위치 재확정(스나이핑)은 이번 범위에서 지원하지 않는다. 등록 모드는 useMapStore의
  // selectedSpotAddress(지도 클릭 시점에만 채워져 핀 드래그·"어디서나 등록" 경로에서
  // stale/빈 값일 수 있음) 대신, 확정 좌표를 직접 재조회한 geo를 우선 사용한다.
  const displayPointName =
    mode === 'edit'
      ? (editPost?.spotName ?? undefined)
      : (geo.spotName ?? pname);
  const displayAddress =
    mode === 'edit'
      ? (editPost?.address ?? undefined)
      : (geo.address ?? address ?? undefined);
  const displayLocationType =
    mode === 'edit'
      ? (editPost?.locationType ?? undefined)
      : (plit ?? undefined);
  const displayLocationGps =
    mode === 'edit'
      ? editPost
        ? `GPS ${editPost.latitude.toFixed(5)}°N, ${editPost.longitude.toFixed(5)}°E · 위치 확정됨`
        : undefined
      : locationGps;

  const showSubmitButton = isOpen && !searchOpen;

  // 헤더(뒤로가기+타이틀) — Sheet.Header(드래그 핸들) 슬롯에 렌더되어 절대 스크롤되지 않고,
  // 드래그 가능 영역도 타이틀바까지 넓어진다(Sheet.Content 내부에 직접 두면 PC/태블릿 등 일부
  // 조건에서 함께 스크롤되는 문제가 있었음 — LiveVideoModal.tsx와 동일한 검증된 패턴).
  const headerSlot = (
    <div className="flex items-center gap-x-[10px] px-[20px] h-[45px] bg-white">
      <SheetDragGuard>
        <button
          type="button"
          onClick={
            searchOpen ? () => handleSearchOpenChange(false) : handleBack
          }
          aria-label="뒤로 가기"
          className="flex items-center justify-center -ml-[6px] w-[32px] h-[32px] outline-none focus:outline-none focus-visible:outline-none"
        >
          <BackArrowIcon />
        </button>
      </SheetDragGuard>
      <h1 className="text-[16px] font-bold text-[#1A1A1A]">
        {searchOpen ? '카테고리 검색' : mode === 'edit' ? '게시물 수정' : '게시물 등록'}
      </h1>
    </div>
  );

  return (
    <>
      <SheetFragment
        headerSlot={headerSlot}
        sheetProps={{
          isOpen,
          onClose: handleClose,
          style: { maxWidth: '100%', margin: '0' },
        }}
        // Sheet.Content 내장 스크롤러를 끄고, 아래 우리 자신의 overflow-y-auto 영역만 스크롤시킨다.
        // (내장 스크롤러를 켜둔 채로 두면 화면 크기별로 어느 쪽이 실제 스크롤을 담당하는지 갈려
        //  PC/태블릿 폭에서 헤더까지 함께 스크롤되는 등 일관되지 않은 동작이 발생했다.)
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
      >
        <PostInputForm
          pointName={displayPointName}
          locationAddress={displayAddress}
          locationGps={displayLocationGps}
          locationType={displayLocationType}
          onLocationEdit={mode === 'edit' ? undefined : handleLocationEdit}
          onSubmit={handleSubmit}
          submitPortalEl={submitPortalEl}
          searchOpen={searchOpen}
          onSearchOpenChange={handleSearchOpenChange}
          initialForm={initialForm}
          submitLabel={mode === 'edit' ? '게시물 수정하기' : undefined}
        />
      </SheetFragment>

      {/*
       * 게시물 등록하기 버튼 — SheetFragment 외부에 진짜 position:fixed.
       * Sheet.Container는 열림/드래그 시 transform:translateY가 적용되어 새 containing block이
       * 생기므로, 버튼을 그 안에 두면 "화면 하단 고정"이 아니라 Sheet 내부 상대 위치가 되어버린다
       * (PointDetailSheetFrame.tsx 길안내 버튼과 동일한 이유로 동일한 패턴을 사용).
       */}
      <div
        ref={submitPortalRef}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          maxWidth: '1024px',
          margin: '0 auto',
          zIndex: 150,
          opacity: showSubmitButton ? 1 : 0,
          pointerEvents: showSubmitButton ? 'auto' : 'none',
          transition: `opacity ${FADE_MS}ms ease`,
        }}
      />
    </>
  );
}
