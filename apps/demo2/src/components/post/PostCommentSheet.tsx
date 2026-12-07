import SheetFragment from '@/components/common/SheetFragment';
import {
  MOBILE_SNAP_TOP_PX,
  SNAP_ANIM_MS,
} from '@/components/common/SheetFragment';
import { useSearchParams } from '@modern-js/runtime/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PostCommentMoreMenu,
  CommentInput,
  CommentModal,
  Z_COMMENT_CEILING,
  Z_COMMENT_INPUT_CEILING,
  showLoginRequiredToast,
  useCloseOverlay,
} from '@mf-project/ui';
import type { PostCommentTarget } from '@mf-project/ui';
import { usePostCommentModel } from '@mf-project/ui';
import usePostExcludeStore from '@/store/usePostExcludeStore';
import useRequireLogin from '@/hooks/useRequireLogin';
import { useIsDemo2ServiceActive } from '@/utils/app-navigation';

/**
 * 게시물 댓글 시트 — 매장(StoreModal.tsx)/LIVE(LiveVideoModal.tsx)와 동일하게
 * 공용 CommentModal(variant="inline" hideInput) + 시트 바깥 고정 CommentInput 구조로 통일한다.
 * headerSlot을 빈 값으로 넘겨 SheetFragment 자체 헤더 대신 CommentModal의 헤더("댓글 N"+닫기)를
 * 유일한 헤더로 쓴다 — 두 서비스와 완전히 동일한 형식.
 */
export default function PostCommentSheet() {
  const [searchParams] = useSearchParams();
  const closeOverlay = useCloseOverlay(['ccmt']);
  const ccmt = searchParams.get('ccmt');
  // 이 시트는 지도 레이아웃에 상시 마운트되고 SheetFragment는 프레임 레이어로 렌더되므로,
  // 지도가 비활성인 동안 열리면 shell의 동일 시트와 겹쳐 두 벌이 뜬다
  const isMapActive = useIsDemo2ServiceActive();
  const isOpen = isMapActive && !!ccmt;
  const detailId = isOpen ? Number(ccmt) : 0;
  const { redirectToLogin } = useRequireLogin();

  const {
    comments,
    displayTotal,
    currentUser,
    isSubmitting,
    hasMore,
    loadMore,
    anchorId,
    releaseAnchor,
    onSubmit,
    onDelete,
    onUpdate,
  } = usePostCommentModel(detailId, redirectToLogin);

  // 차단은 사람 단위라 그 사용자의 게시물도 지도·리스트에서 함께 빠져야 한다
  const addBlockedUser = usePostExcludeStore((s) => s.addBlockedUser);

  // 더보기 메뉴는 댓글 시트 위에 뜨는 별도 레이어라 대상만 로컬로 들고 있으면 된다
  const [menuTarget, setMenuTarget] = useState<PostCommentTarget | null>(
    null,
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const editingText =
    comments.find((c) => Number(c.id) === editingId)?.text ?? '';

  // 시트는 닫혀도 마운트된 채라, 편집·메뉴 상태를 비워야 다시 열 때 처음 상태로 보인다
  useEffect(() => {
    if (isOpen) return;
    setEditingId(null);
    setMenuTarget(null);
  }, [isOpen]);

  // 반오픈 스냅에서는 시트가 MOBILE_SNAP_TOP_PX 만큼 아래로 밀려 그만큼이 화면 밖으로 나간다 —
  // 보이는 영역만큼만 높이를 잡아야 목록이 스크롤된다(StoreModal 댓글 시트와 동일 규칙).
  const [isFull, setIsFull] = useState(false);
  const isFullTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // onSnap이 애니메이션 시작 전에 동기 호출돼, 즉시 반영하면 relayout이 전환과 겹쳐 끊겨 보인다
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
    : `calc(100% - ${MOBILE_SNAP_TOP_PX}px)`;

  const handleClose = () => closeOverlay();

  return (
    <>
      <SheetFragment
        mobileSnap
        // 댓글은 스택 깊이와 무관하게 항상 모든 상세보다 위여야 하므로 overlayStack.ts의
        // 고정 상한선을 쓴다(스택 티어와 섞이는 숫자를 쓰면 깊은 체인에서 역전될 수 있다).
        zIndex={Z_COMMENT_CEILING}
        headerSlot={<></>}
        sheetProps={{
          isOpen,
          onClose: handleClose,
          // full = snapIndex 2 (mobileSnap: [0, -MOBILE_SNAP_TOP_PX, 1])
          onSnap: handleSnap,
          style: { pointerEvents: 'none', maxWidth: '100%', margin: '0' },
        }}
        contentProps={{ scrollStyle: { overflow: 'hidden' } }}
        // 댓글 모달이 뜬 동안엔 배경(지도)을 조작·스크롤하지 못하도록 백드롭이 클릭을 막고
        // 검은 반투명(사용자 제공 스펙: #000, opacity 0.7)으로 뒤를 덮는다. react-modal-sheet는
        // style.pointerEvents를 무시하고 onClick/onTap 존재 여부로 clickable을 결정하므로
        // (SheetBackdrop 내부: pointerEvents = isClickable(rest) ? 'auto' : 'none'),
        // onClick을 넘겨야 실제로 배경 클릭이 막힌다 — 겸사겸사 배경 탭으로 닫기도 지원.
        backdropProps={{
          onClick: handleClose,
          // opacity를 고정하면 라이브러리가 매 프레임 쓰는 페이드값과 부딪혀 딤이 깜박인다 —
          // 투명도는 색에 담아 다른 시트들과 같은 방식으로 서서히 뜨게 한다
          style: { backgroundColor: 'rgba(0, 0, 0, 0.7)' },
        }}
      >
        <div
          style={{
            height: contentHeight,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* 댓글 입력바 높이(58px)만큼 미리 비워둬 마지막 댓글이 하단 고정 입력바에 가려지지 않게 함 */}
          <div className="flex-1 min-h-0" style={{ paddingBottom: '58px' }}>
            {ccmt && (
              <CommentModal
                open
                variant="inline"
                hideInput
                title="댓글"
                count={displayTotal}
                comments={comments}
                hasMore={hasMore}
                onLoadMore={loadMore}
                anchorId={anchorId}
                onAnchorRelease={releaseAnchor}
                currentUser={currentUser}
                onSubmit={onSubmit}
                onMore={(comment) => {
                  // 비로그인은 메뉴를 열지 않고 안내만 한다
                  if (!currentUser?.id) {
                    showLoginRequiredToast();
                    return;
                  }
                  setMenuTarget({
                    id: Number(comment.id),
                    userId: comment.user?.id
                      ? Number(comment.user.id)
                      : undefined,
                    nickName: comment.user?.nickName ?? undefined,
                    isMine: comment.isMine,
                    isDeletedUser: !!comment.user?.isDelete,
                  });
                }}
                onClose={handleClose}
              />
            )}
          </div>
        </div>
      </SheetFragment>

      {/* Sheet.Container가 drag 시 transform으로 움직이므로 입력바는 시트 바깥에 fixed로 분리 */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            maxWidth: '1024px',
            margin: '0 auto',
            zIndex: Z_COMMENT_INPUT_CEILING,
          }}
          className="bg-white"
        >
          <CommentInput
            currentUser={currentUser}
            isSubmitting={isSubmitting}
            initialText={editingText}
            editKey={editingId}
            onCancelEdit={() => setEditingId(null)}
            onSubmit={async ({ text }) => {
              if (editingId != null) {
                await onUpdate(editingId, text);
                setEditingId(null);
                return;
              }
              await onSubmit({ text });
            }}
          />
        </div>
      )}

      <PostCommentMoreMenu
        target={menuTarget}
        onClose={() => setMenuTarget(null)}
        onBlocked={addBlockedUser}
        onEdit={(id: number) => setEditingId(id)}
        onDelete={async (id: number) => {
          const found = comments.find((c) => Number(c.id) === id);
          if (found) await onDelete(found);
          // 편집 대상이 사라졌는데 입력창이 그 상태로 남으면 없는 댓글을 수정하게 된다
          if (editingId === id) setEditingId(null);
        }}
      />
    </>
  );
}
