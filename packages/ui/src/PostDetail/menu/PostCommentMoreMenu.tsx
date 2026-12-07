import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@mf-project/global-state';
import { usePostExcludeStore } from '@mf-project/global-state';
import { Z_COMMENT_MENU } from '../../common/overlayStack';
import IcBan from '../../icons/IcBan';
import IcHide from '../../icons/IcHide';
import IcPen from '../../icons/IcPen';
import IcReport from '../../icons/IcReport';
import IcTrash from '../../icons/IcTrash';
import { showToast } from '../../Toast';
import { showDeletedUserBlockToast } from '../../common/loginRequired';
import { useBackDismiss } from '../../common/useBackDismiss';
import { FrameOverlay } from '../FrameOverlay';
import { SHEET_CLOSE_MS } from '../sheetMotion';
import { SHEET_EASE } from '../sheetMotion';
import { SHEET_OPEN_MS } from '../sheetMotion';
import { scheduleSheetEnter } from '../sheetMotion';
import MenuRow from './MenuRow';
import AccuseReasonSheet from './AccuseReasonSheet';
import ModerateConfirmModal from './ModerateConfirmModal';
import type { ModerateVariant } from './ModerateConfirmModal';
import type { AccuseReason } from './accuseReasons';
import { COMMENT_ACCUSE_REASONS } from './accuseReasons';
import {
  useCreatePostCommentAccuse,
  useCreatePostCommentHiding,
  useCreateUserExclusion,
} from '../hooks/usePostMutations';

export interface PostCommentTarget {
  id: number;
  userId?: number;
  nickName?: string;
  isMine?: boolean;
  /** 탈퇴 회원이면 차단 대상이 없어 흐리게 표시하고 클릭 시 사유만 알린다 */
  isDeletedUser?: boolean;
}

interface PostCommentMoreMenuProps {
  /** null이면 닫힘 — 열 때 대상 댓글을 넣는다 */
  target: PostCommentTarget | null;
  onClose: () => void;
  /** 수정 진입 — 편집 입력 UI는 소비처가 소유한다 */
  onEdit?: (commentId: number) => void;
  onDelete?: (commentId: number) => Promise<void> | void;
  /** 차단 후 목록에서 걷어낼 수 있게 소비처에 알린다 */
  onBlocked?: (userId: number) => void;
}

// ModerateConfirmModal의 기본 문구는 게시물 기준이라 댓글 메뉴는 자기 문구를 넘겨야 한다.
// hide는 안내문이 길어 컴포넌트가 소유하고 주어(subject)만 넘긴다.
const CONFIRM_TITLES: Partial<Record<ModerateVariant, string>> = {
  accuse: '정말 신고하시겠습니까?',
  block: '이 사용자를 차단할까요?',
  delete: '이 댓글을 삭제할까요?',
};

const CONFIRM_DESCRIPTIONS: Partial<Record<ModerateVariant, string>> = {
  delete: '삭제한 댓글은 복구할 수 없어요.',
};

/**
 * 댓글 더보기("…") 메뉴 — 본인 댓글이면 수정/삭제, 남의 댓글이면 신고/숨기기/차단.
 * 게시물 상세의 더보기 메뉴와 같은 조각(MenuRow·AccuseReasonSheet·ModerateConfirmModal)을 쓴다.
 *
 * 댓글 시트(z 500)보다 위에 떠야 하므로 Z_COMMENT_MENU를 쓴다.
 */
export function PostCommentMoreMenu({
  target,
  onClose,
  onEdit,
  onDelete,
  onBlocked,
}: PostCommentMoreMenuProps) {
  const myUserId = useAuthStore((s) => s.user?.id);
  const addHiddenComment = usePostExcludeStore((s) => s.addHiddenComment);
  const addBlockedUser = usePostExcludeStore((s) => s.addBlockedUser);
  const [mounted, setMounted] = useState(!!target);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<'menu' | 'accuse'>('menu');
  const [confirm, setConfirm] = useState<{
    variant: ModerateVariant;
    note?: string;
  } | null>(null);

  const { createPostCommentAccuse } = useCreatePostCommentAccuse();
  const { createPostCommentHiding } = useCreatePostCommentHiding();
  const { createUserExclusion } = useCreateUserExclusion();
  // 훅은 아래 early return보다 위에 있어야 한다 — 렌더마다 훅 개수가 같아야 하기 때문
  const lastConfirmRef = useRef<{
    variant: ModerateVariant;
    note?: string;
  } | null>(null);
  // 확인 모달은 닫힘 트랜지션 동안 DOM에 남아 클릭을 더 받는다 — state로는 같은 렌더의
  // confirm을 세 번 다 보게 되므로 ref로 한 번만 실행되게 잠근다
  const ranRef = useRef(false);

  // 뒤로가기는 이 메뉴에서 끝나야 한다 — 겹마다 자기 항목을 쌓아야 안쪽부터 한 겹씩 닫힌다
  useBackDismiss(!!target, () => onClose(), 'afCommentMenu');
  useBackDismiss(step === 'accuse', () => setStep('menu'), 'afCommentAccuse');
  useBackDismiss(!!confirm, () => setConfirm(null), 'afCommentConfirm');

  useEffect(() => {
    if (target) {
      setMounted(true);
      setStep('menu');
      setConfirm(null);
      ranRef.current = false;
      return scheduleSheetEnter(() => setVisible(true));
    }
    setVisible(false);
    const timer = setTimeout(() => setMounted(false), SHEET_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [target]);

  if (!mounted) return null;

  const failToast = () => {
    showToast({ message: '처리에 실패했습니다. 잠시 후 다시 시도해주세요.' });
  };

  // 신고/숨기기/차단은 로컬 제외·토스트·닫기를 먼저 처리하고 mutation은 백그라운드로 던진다 —
  // 네트워크를 기다리지 않아야 즉시·무깜박임으로 목록에서 사라진다(게시물 더보기 메뉴와 동일).
  const runAccuse = (note: string) => {
    if (!target || !myUserId) return;
    // 서버가 즉시 가려주지 않으므로 신고한 댓글은 내 화면에서 바로 제외한다
    addHiddenComment(target.id);
    showToast({ message: '신고가 접수되었습니다.' });
    onClose();
    createPostCommentAccuse({
      postCommentId: target.id,
      note,
      userId: myUserId,
    }).catch(failToast);
  };

  const runHide = () => {
    if (!target || !myUserId) return;
    addHiddenComment(target.id);
    showToast({ message: '댓글을 숨겼습니다.' });
    onClose();
    createPostCommentHiding({
      postCommentId: target.id,
      userId: myUserId,
    }).catch(failToast);
  };

  const runBlock = () => {
    if (!target?.userId || !myUserId) return;
    const excludedUserId = target.userId;
    addBlockedUser(excludedUserId);
    showToast({ message: '사용자를 차단했습니다.' });
    onBlocked?.(excludedUserId);
    onClose();
    createUserExclusion({
      excludedUserId,
      userId: myUserId,
    }).catch(failToast);
  };

  // 삭제만 await한다 — 소비처가 서버 응답을 확인하고 목록·편집 상태를 정리하는 구조다
  const runDelete = async () => {
    if (!target) return;
    try {
      await onDelete?.(target.id);
    } catch {
      failToast();
    }
    onClose();
  };

  const handleConfirm = () => {
    if (ranRef.current) return;
    const variant = confirm?.variant;
    const note = confirm?.note;
    if (!variant) return;
    ranRef.current = true;
    setConfirm(null);
    if (variant === 'accuse' && note) runAccuse(note);
    else if (variant === 'hide') runHide();
    else if (variant === 'block') runBlock();
    else if (variant === 'delete') void runDelete();
  };

  // confirm이 null이 되어도 닫힘 애니메이션 동안은 마지막 값을 그려야 기본값 'accuse'로
  // 되돌아가 "정말 신고하시겠습니까?"가 잠깐 보이지 않는다
  if (confirm) lastConfirmRef.current = confirm;
  const lastConfirm = confirm ?? lastConfirmRef.current;

  const isMine = !!target?.isMine;

  return (
    <FrameOverlay zIndex={Z_COMMENT_MENU}>
      <div
        aria-hidden="true"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.7)',
          opacity: visible ? 1 : 0,
          transition: `opacity ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      />

      {/* 신고 사유 선택 — 메뉴 위에 우→좌로 덮는다 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          transform: step === 'accuse' ? 'translateX(0)' : 'translateX(100%)',
          transition: `transform ${SHEET_OPEN_MS}ms ${SHEET_EASE}`,
          pointerEvents: step === 'accuse' ? 'auto' : 'none',
        }}
      >
        {step === 'accuse' && (
          <AccuseReasonSheet
            title="이 댓글에 문제가 있나요?"
            reasons={COMMENT_ACCUSE_REASONS}
            onBack={() => setStep('menu')}
            onOpenPolicy={() => {}}
            onSelectReason={(reason: AccuseReason) =>
              setConfirm({ variant: 'accuse', note: reason.description })
            }
          />
        )}
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1,
          background: '#FFFFFF',
          borderRadius: '12px 12px 0 0',
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transition: `transform ${visible ? SHEET_OPEN_MS : SHEET_CLOSE_MS}ms ${SHEET_EASE}`,
        }}
      >
        <div
          className="px-[24px]"
          style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
        >
          <div className="rounded-[4px]">
            {isMine ? (
              <>
                <MenuRow
                  icon={<IcPen />}
                  label="수정하기"
                  onClick={() => {
                    if (!target) return;
                    onEdit?.(target.id);
                    onClose();
                  }}
                />
                <MenuRow
                  icon={<IcTrash />}
                  label="삭제하기"
                  onClick={() => setConfirm({ variant: 'delete' })}
                  showDivider={false}
                />
              </>
            ) : (
              <>
                <MenuRow
                  icon={<IcReport />}
                  label="신고하기"
                  onClick={() => setStep('accuse')}
                />
                <MenuRow
                  icon={<IcHide />}
                  label="댓글 숨기기"
                  onClick={() => setConfirm({ variant: 'hide' })}
                />
                <MenuRow
                  icon={<IcBan />}
                  label="차단하기"
                  onClick={() => {
                    if (target?.isDeletedUser) {
                      showDeletedUserBlockToast();
                      return;
                    }
                    setConfirm({ variant: 'block' });
                  }}
                  muted={target?.isDeletedUser}
                  showDivider={false}
                />
              </>
            )}
          </div>
        </div>
      </div>

      <ModerateConfirmModal
        isOpen={!!confirm}
        variant={lastConfirm?.variant ?? 'accuse'}
        note={lastConfirm?.note}
        title={lastConfirm ? CONFIRM_TITLES[lastConfirm.variant] : undefined}
        description={
          lastConfirm ? CONFIRM_DESCRIPTIONS[lastConfirm.variant] : undefined
        }
        subject="댓글"
        preview={target?.nickName ? { nickName: target.nickName } : undefined}
        zIndex={Z_COMMENT_MENU + 10}
        onCancel={() => setConfirm(null)}
        onConfirm={handleConfirm}
      />
    </FrameOverlay>
  );
}

export default PostCommentMoreMenu;
