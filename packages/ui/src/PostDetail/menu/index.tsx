import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useNavigate } from 'react-router';
import { useAuthStore } from '@mf-project/global-state';
import { useQueryModal } from '../../common/useQueryModal';
import { useBackDismiss } from '../../common/useBackDismiss';
import { Z_POST_MENU } from '../../common/overlayStack';
import { showToast } from '../../Toast';
import { showDeletedUserBlockToast } from '../../common/loginRequired';
import IcX from '../../icons/IcX';
import { SHEET_EASE } from '../sheetMotion';
import { SHEET_OPEN_MS } from '../sheetMotion';
import { SHEET_CLOSE_MS } from '../sheetMotion';
import { scheduleSheetEnter } from '../sheetMotion';
import {
  useCreatePostAccuse,
  useCreatePostHiding,
  useCreateUserExclusion,
  useDeletePost,
} from '../hooks/usePostMutations';
import { FrameOverlay } from '../FrameOverlay';
import OwnPostMenu from './OwnPostMenu';
import OtherPostMenu from './OtherPostMenu';
import AccuseReasonSheet from './AccuseReasonSheet';
import ReportPolicySheet from './ReportPolicySheet';
import { AccuseReason } from './accuseReasons';
import ModerateConfirmModal, {
  ModeratePreview,
  ModerateVariant,
} from './ModerateConfirmModal';

/** 게시물 상세 위에 쌓이는 단계 쿼리 — 링크로 직접 열 수 없고, 실행이 끝나면 한 번에 걷어낸다 */
export const STEP_KEYS = ['cmenu', 'accuse', 'policy'];

interface PostMenuProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  isOwner: boolean;
  ownerUserId: number;
  /** 작성자가 탈퇴한 회원인지 — 차단/숨김 대상이 없어 신고만 남긴다 */
  isDeletedUser?: boolean;
  /** 숨김/차단 중앙 확인 모달에 넣을 간략 게시물 정보(이미지 제외) */
  preview?: ModeratePreview;
  /** 내 게시물 - 수정하기 클릭 */
  onEdit: () => void;
  /** 내 게시물 - 삭제 성공 후 */
  onDeleted: () => void;
  /** 타인 게시물 - 신고/숨김/차단 성공 후 (공통) */
  onModerated: () => void;
  /** 숨김/차단을 목록에서 즉시 빼려면 호스트가 로컬 제외 목록에 반영해야 한다 */
  onHidden?: (postId: number) => void;
  onBlocked?: (userId: number) => void;
  /** 검수(auditStatus) 완료된 게시물 — 서버가 수정/삭제를 거부하는 상태(실측 확인).
   * true면 수정하기/삭제하기 클릭 시 mutation을 시도하지 않고 바로 안내 토스트만 띄운다. */
  isAuditLocked?: boolean;
}

/**
 * 게시물 상세 "..." 더보기 바텀시트 — 시안(node 1468-17234) 기준 타이틀 없는 X-only 헤더 +
 * 그림자 카드 리스트, 하단 확정 버튼 없이 행 클릭이 바로 동작한다. 상품기법/미끼 선택 모달
 * (SelectBottomModal.tsx)과 동일하게 react-modal-sheet(SheetFragment) 대신 FrameOverlay
 * (document.body 포탈 + 1024px 중앙 컬럼) + translateY 트랜지션으로 직접 구현한다.
 *
 * 내 게시물: 수정하기/삭제하기. 타인 게시물: 신고하기/게시글 숨기기/사용자 차단.
 * 신고하기는 바텀시트가 아니라 **별도 풀스크린 오버레이**(AccuseReasonSheet, 코너 없음)를
 * 우→좌로 슬라이드해 띄운다(시안 image#11 기준). 신고 정책은 그 위로 한 겹 더 슬라이드.
 * 신고/숨기기/차단/삭제는 실제 실행 전 중앙 확인 모달(ModerateConfirmModal)을 한 번 더 거친다.
 * 확인 클릭 시 exclude store 반영(낙관) → 토스트·닫기·복귀를 먼저 처리해 네트워크 대기 없이
 * 즉시·무깜박임으로 화면이 바뀌고, mutation은 백그라운드로 던진다(실패해도 로컬 제외는 유지).
 */
const PostMenu = ({
  isOpen,
  onClose,
  postId,
  isOwner,
  ownerUserId,
  isDeletedUser,
  preview,
  onEdit,
  onDeleted,
  onModerated,
  onHidden,
  onBlocked,
  isAuditLocked,
}: PostMenuProps) => {
  // 단계마다 쿼리를 쌓아야 뒤로가기가 한 겹씩 걷어낸다 — 로컬 state면 뒤로가기에 반응하지 않는다
  const accuse = useQueryModal('accuse');
  const policy = useQueryModal('policy');
  const showAccuse = accuse.isOpen;
  const showPolicy = policy.isOpen;
  // 확인 모달은 단계가 아니라 즉석 결정이라 히스토리를 쌓지 않는다
  const [confirm, setConfirm] = useState<{
    variant: ModerateVariant;
    note?: string;
  } | null>(null);
  // 뒤로가기는 취소로 끝나 더보기 메뉴로 돌아가야 한다
  useBackDismiss(!!confirm, () => setConfirm(null), 'afPostConfirm');
  // 닫힘 애니메이션 동안 내용이 비지 않도록 confirm이 null이 돼도 마지막 값을 유지한다.
  const [lastConfirm, setLastConfirm] = useState<{
    variant: ModerateVariant;
    note?: string;
  } | null>(null);
  useEffect(() => {
    if (confirm) setLastConfirm(confirm);
  }, [confirm]);

  // 닫힘 트랜지션(translateY)이 끝난 뒤 DOM 제거 — SelectBottomModal.tsx와 동일한 패턴.
  const [mounted, setMounted] = useState(isOpen);
  // 마운트 직후 닫힌 위치에서 시작해야 다음 프레임 전환이 transition 대상이 된다.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      return scheduleSheetEnter(() => setVisible(true));
    }
    setVisible(false);
    const timer = setTimeout(() => setMounted(false), SHEET_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const location = useLocation();
  const navigate = useNavigate();
  const myUserId = useAuthStore((s) => s.user?.id);

  // 메뉴가 쌓은 엔트리를 되감아 상세를 현재 엔트리로 만들어야 onModerated의 replace 닫기가
  // 백스택에 방금 처리한 상세를 남기지 않는다
  const pendingRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const run = pendingRef.current;
    if (!run) return;
    pendingRef.current = null;
    run();
  }, [location.key]);

  const runAfterRewind = (run: () => void) => {
    if (pendingRef.current) return;
    const params = new URLSearchParams(window.location.search);
    // useBackDismiss가 쌓은 더미 1칸 + 열려 있는 단계 쿼리
    const depth = 1 + STEP_KEYS.filter((key) => params.has(key)).length;
    pendingRef.current = run;
    navigate(-depth);
  };
  const addHidden = (id: number) => onHidden?.(id);
  const addBlockedUser = (userId: number) => onBlocked?.(userId);

  const { createPostAccuse } = useCreatePostAccuse();
  const { createPostHiding } = useCreatePostHiding();
  const { createUserExclusion } = useCreateUserExclusion();
  const { deletePost } = useDeletePost();

  // 실행이 끝나 단계를 통째로 접을 때는 쌓아둔 쿼리를 한 번에 걷어낸다
  const resetAndClose = () => {
    const params = new URLSearchParams(location.search);
    STEP_KEYS.forEach((key) => params.delete(key));
    const search = params.toString();
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : '' },
      { replace: true },
    );
    onClose();
  };

  const requireLogin = () => {
    if (myUserId) return true;
    showToast({ message: '로그인이 필요한 기능입니다.' });
    setConfirm(null);
    resetAndClose();
    return false;
  };

  const handleEdit = () => {
    if (isAuditLocked) {
      showToast({ message: '검수 완료된 게시물은 수정하실 수 없습니다.' });
      resetAndClose();
      return;
    }
    // 이동이 cmenu 쿼리를 걷어가므로 여기서 닫으면 뒤로가기와 겹친다
    onEdit();
  };

  const handleDeleteClick = () => {
    if (isAuditLocked) {
      showToast({ message: '검수 완료된 게시물은 삭제하실 수 없습니다.' });
      resetAndClose();
      return;
    }
    setConfirm({ variant: 'delete' });
  };

  // 삭제 — 낙관 우선: exclude 반영 + 토스트 + 닫기/복귀를 먼저 처리하고, mutation은 백그라운드로
  // 던진다(await로 UI를 막지 않는다 → 네트워크 대기 없이 즉시·무깜박임).
  const handleDeleteConfirm = () => {
    addHidden(postId);
    showToast({ message: '게시물을 삭제했어요.' });
    onDeleted();
    deletePost(postId).catch(() => {
      showToast({ message: '삭제에 실패했어요. 잠시 후 다시 시도해주세요.' });
    });
  };

  // 사유 행 클릭 → 바로 mutate하지 않고 중앙 확인 모달을 띄운다(선택 상태·하단 버튼 없음).
  const handleSelectReason = (reason: AccuseReason) => {
    if (!myUserId) return;
    setConfirm({ variant: 'accuse', note: reason.description });
  };

  const handleConfirmAccuse = (note: string) => {
    addHidden(postId);
    showToast({ message: '신고가 접수됐어요.' });
    onModerated();
    createPostAccuse({ postId, note, userId: myUserId! }).catch(() => {
      showToast({ message: '신고에 실패했어요. 잠시 후 다시 시도해주세요.' });
    });
  };

  const handleConfirmHide = () => {
    addHidden(postId);
    showToast({ message: '게시글을 숨겼어요.' });
    onModerated();
    createPostHiding({ postId, userId: myUserId! }).catch(() => {
      showToast({ message: '처리에 실패했어요. 잠시 후 다시 시도해주세요.' });
    });
  };

  const handleConfirmBlock = () => {
    addBlockedUser(ownerUserId);
    showToast({ message: '사용자를 차단했어요.' });
    onModerated();
    // 서버 게시물·댓글 목록 필터가 보는 건 UserExclusion 한 벌뿐이다(userBlock은 관리자 제재)
    createUserExclusion({
      excludedUserId: ownerUserId,
      userId: myUserId!,
    }).catch(() => {
      showToast({ message: '처리에 실패했어요. 잠시 후 다시 시도해주세요.' });
    });
  };

  const handleConfirm = () => {
    if (!confirm) return;
    if (!requireLogin()) return;
    const { variant, note } = confirm;
    runAfterRewind(() => {
      if (variant === 'accuse') handleConfirmAccuse(note ?? '');
      else if (variant === 'hide') handleConfirmHide();
      else if (variant === 'block') handleConfirmBlock();
      else handleDeleteConfirm();
    });
  };

  if (!mounted) return null;
  if (typeof document === 'undefined') return null;

  return (
    <>
      <FrameOverlay zIndex={Z_POST_MENU}>
        {/* backdrop */}
        <div
          aria-hidden="true"
          onClick={resetAndClose}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            zIndex: 200,
            opacity: visible ? 1 : 0,
            transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
          }}
        />
        {/* sheet */}
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            background: '#fff',
            borderRadius: '8px 8px 0 0',
            zIndex: 201,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transform: visible ? 'translateY(0)' : 'translateY(100%)',
            transition: `transform ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
          }}
        >
          {/* 헤더 — 시안(Modal/Bottom/Head)의 "타이틀"은 display:none이라 X만 우측 정렬로 노출 */}
          <div className="flex shrink-0 items-center justify-end pb-[12px] pl-[24px] pr-[20px] pt-[24px]">
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="닫기"
              className="flex h-[22px] w-[18px] items-center justify-center outline-none focus:outline-none focus-visible:outline-none"
            >
              <IcX width={18} height={18} fill="#1A1A1A" />
            </button>
          </div>

          {isOwner ? (
            <OwnPostMenu
              onEdit={handleEdit}
              onDelete={handleDeleteClick}
              isAuditLocked={isAuditLocked}
            />
          ) : (
            <OtherPostMenu
              isDeletedUser={isDeletedUser}
              onAccuse={() => accuse.open()}
              onHide={() => setConfirm({ variant: 'hide' })}
              onBlock={() => {
                if (isDeletedUser) {
                  showDeletedUserBlockToast();
                  return;
                }
                setConfirm({ variant: 'block' });
              }}
            />
          )}
        </div>

        {/* 신고 종류 선택 — 바텀시트와 별개의 풀스크린 오버레이, 우→좌 슬라이드 */}
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#fff',
            zIndex: 210,
            transform: showAccuse ? 'translateX(0)' : 'translateX(100%)',
            transition: `transform ${showAccuse ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
          }}
        >
          <AccuseReasonSheet
            onBack={() => accuse.close()}
            onOpenPolicy={() => policy.open()}
            onSelectReason={handleSelectReason}
          />
        </div>

        {/* 신고 정책 상세 — 신고 화면 위로 한 겹 더 슬라이드 */}
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#fff',
            zIndex: 211,
            transform: showPolicy ? 'translateX(0)' : 'translateX(100%)',
            transition: `transform ${showPolicy ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
          }}
        >
          <ReportPolicySheet onBack={() => policy.close()} />
        </div>
      </FrameOverlay>

      {lastConfirm && (
        <ModerateConfirmModal
          isOpen={!!confirm}
          variant={lastConfirm.variant}
          note={lastConfirm.note}
          preview={preview}
          onCancel={() => setConfirm(null)}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
};

export default PostMenu;
