import { convertImageUrl } from '../ItemDetail/utils';
import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { IcCommentSend } from './icons';
import { useComposerInset, useIsCompactViewport } from './utils';
import { COMMENT_LOGIN_REQUIRED_MESSAGE } from '../common/loginRequired';
import { useBackDismiss } from '../common/useBackDismiss';
import type { CommentInputProps } from './types';

// 컴포저 오버레이는 항상 다른 모든 레이어(바텀시트 등) 위에 떠야 한다.
const COMPOSER_Z_INDEX = 2147483647;

interface ComposerRowProps {
  currentUser: CommentInputProps['currentUser'];
  placeholder: string;
  text: string;
  isSubmitting?: boolean;
  canSubmit: boolean;
  showActions: boolean;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
}

function ComposerRow({
  currentUser,
  placeholder,
  text,
  isSubmitting,
  canSubmit,
  showActions,
  onChangeText,
  onSubmit,
  inputRef,
  inputProps,
}: ComposerRowProps) {
  return (
    <div className="flex items-center gap-x-[6px] px-4 py-[10px]">
      {showActions && (
        <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0 bg-[#eee]">
          {currentUser?.profileImage && (
            <img
              src={convertImageUrl(currentUser.profileImage, 100) ?? undefined}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="text"
        className="flex-1 min-w-0 border-0 bg-[#F3F3F3] rounded-[4px] px-3 py-[10px] text-[15px] text-[#363636] leading-[18px] outline-none shadow-none ring-0 ring-offset-0 focus:outline-none focus:shadow-none focus:ring-0 focus:ring-offset-0 placeholder:text-[#AAAAAA]"
        placeholder={placeholder}
        value={text}
        disabled={isSubmitting}
        onChange={(e) => onChangeText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSubmit();
        }}
        {...inputProps}
      />

      {showActions && (
        <button
          type="button"
          aria-label="댓글 등록"
          className="flex-shrink-0 w-[38px] h-[38px] rounded-[4px] flex items-center justify-center"
          style={{ backgroundColor: canSubmit ? '#32008C' : '#EEEEEE' }}
          disabled={!canSubmit}
          // mousedown 시 포커스가 button으로 넘어가 input이 blur되면 컴포저가 먼저 닫혀버리므로,
          // 기본 포커스 이동을 막아 input 포커스를 유지한 채 click만 받는다.
          onMouseDown={(e) => e.preventDefault()}
          onClick={onSubmit}
        >
          <IcCommentSend fill={canSubmit ? '#FFFFFF' : '#AAAAAA'} />
        </button>
      )}
    </div>
  );
}

export function CommentInput({
  currentUser,
  placeholder = '댓글 올리기',
  isSubmitting,
  onSubmit,
  initialText,
  editKey = null,
  onCancelEdit,
}: CommentInputProps) {
  const [text, setText] = useState('');
  const [composing, setComposing] = useState(false);
  const isCompact = useIsCompactViewport();
  const overlayRef = useRef<HTMLInputElement>(null);
  const overlayContainerRef = useRef<HTMLDivElement>(null);
  const inset = useComposerInset(overlayContainerRef);

  // 편집 대상이 사라지면 본문도 비워야 삭제한 내용이 새 댓글로 등록되지 않는다
  const prevEditKeyRef = useRef<string | number | null | undefined>(editKey);
  // 수정 대상이 바뀔 때만 본문을 갈아끼운다 — 매 렌더 덮으면 타이핑이 되돌려진다
  useEffect(() => {
    const prev = prevEditKeyRef.current;
    prevEditKeyRef.current = editKey;
    if (editKey == null) {
      if (prev != null) setText('');
      return;
    }
    setText(initialText ?? '');
    // initialText는 editKey에 종속된 값이라 의존성에 넣지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editKey]);

  // 컴포저를 닫는 탭은 컴포저에서 끝나야 한다 — 뒤 레이어가 같은 제스처로 함께 닫히면 안 된다
  const swallowNextClick = () => {
    if (typeof document === 'undefined') return;
    const swallow = (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener('click', swallow, true);
    setTimeout(() => document.removeEventListener('click', swallow, true), 400);
  };

  const canSubmit = text.trim().length > 0 && !isSubmitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    await onSubmit({ text: text.trim() });
    setText('');
    // 등록이 끝나면 작성 화면에서 빠져나와야 결과(목록)를 볼 수 있다
    overlayRef.current?.blur();
    setComposing(false);
  };

  const handleCancelEdit = () => {
    setText('');
    onCancelEdit?.();
  };

  // 태블릿/모바일 전용 컴포저: 하단 고정 트리거를 탭하면 그 순간 body 최상단에 딤 배경 + 작성용
  // input(오버레이)을 띄우고, 트리거는 display:none으로 감춘다. 트리거/오버레이는 같은 text state를
  // 공유해 값이 자동 동기화된다.
  // flushSync로 오버레이를 동기 마운트한 뒤 같은 탭 제스처 안에서 focus()해야 iOS Safari가 사용자
  // 제스처로 인식해 키보드를 띄운다 — 비동기 타이밍에 focus()하면 키보드가 안 뜬다.
  // preventScroll:true — 우리 위치는 이미 (아래) paddingBottom으로 직접 잡고 있으므로, 브라우저가
  // "포커스된 요소를 보이게 하려 문서를 스크롤"하는 기본 동작은 불필요하고 오히려 해롭다. 우리
  // 오버레이는 position:fixed라 그 스크롤에 영향받지 않지만, 지도처럼 fixed가 아닌 나머지 콘텐츠는
  // 그 스크롤에 딸려 순간 움직인다(실제로 겪은 회귀) — 이 옵션으로 브라우저의 자동 스크롤 자체를 끈다.
  const openComposer = () => {
    flushSync(() => setComposing(true));
    overlayRef.current?.focus({ preventScroll: true });
  };

  const closeComposer = () => setComposing(false);

  useBackDismiss(composing, () => setComposing(false), 'afCommentComposer');

  // 안드로이드 백버튼은 키보드만 닫고 input의 focus는 유지한다 — blur 이벤트가 안 뜬다. 그런 경로까지
  // 커버하기 위해 "키보드가 실제로 닫혔다"는 신호로도 컴포저를 닫는다. 어느 브라우저든(크롬·삼성·iOS·
  // 웹뷰) 키보드가 뜨면 visualViewport.height는 반드시 줄어들므로, 세션 중 관측된 최대 높이 대비
  // 수축량을 신호로 쓴다 — innerHeight 기반 공식과 달리 브라우저별 의미 차이가 없다.
  // 빠른 재클릭 레이스에도 안전: 키보드가 닫히는 중 재오픈하면 기준치(maxHeight)가 작게 잡혀 자동
  // 닫힘이 그 세션만 비활성화될 뿐(수동 blur·딤 탭 닫힘은 항상 동작), 잘못 닫히는 일은 없다.
  // 키보드가 도로 닫히며 vv.height가 커지면 maxHeight가 갱신돼 자가 회복한다.
  useEffect(() => {
    if (!composing) return;
    const vv = window.visualViewport;
    if (!vv) return;
    let maxHeight = vv.height;
    let openedOnce = false;
    const check = () => {
      maxHeight = Math.max(maxHeight, vv.height);
      const shrunk = maxHeight - vv.height;
      if (shrunk > 100) {
        openedOnce = true;
      } else if (openedOnce && shrunk < 50) {
        setComposing(false);
      }
    };
    vv.addEventListener('resize', check);
    return () => vv.removeEventListener('resize', check);
  }, [composing]);

  // 컴포저가 열려 있는 동안 배경 드래그/스크롤을 물리적으로 차단한다. touchAction:'none'(CSS)만으로는
  // iOS 러버밴드를 완전히 막지 못하고, React의 합성 touchmove 리스너는 기본적으로 passive라
  // preventDefault()가 무시된다 — 네이티브로 { passive:false } 등록해야 실제로 막힌다
  // (SheetFragment.tsx의 SheetDragGuard와 동일한 이유).
  useEffect(() => {
    if (!composing) return;
    const el = overlayContainerRef.current;
    if (!el) return;
    const preventTouchMove = (e: TouchEvent) => e.preventDefault();
    el.addEventListener('touchmove', preventTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', preventTouchMove);
  }, [composing]);

  // 수정 중임을 알리고 빠져나갈 길을 준다 — 없으면 작성으로 되돌아갈 방법이 없다
  const editBanner =
    onCancelEdit && editKey != null ? (
      <div className="flex items-center justify-between px-4 py-[6px] bg-[#F1F2F7]">
        <span className="text-[12px] text-[#767676]">댓글 수정 중</span>
        <button
          type="button"
          onClick={handleCancelEdit}
          className="text-[12px] font-medium text-[#6433DF]"
        >
          취소
        </button>
      </div>
    ) : null;

  // 비로그인은 입력창 대신 안내만 — 로그인 화면으로 밀어내지 않는다
  if (!currentUser?.id) {
    return (
      <div
        className="flex-shrink-0 bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="h-px bg-[#191919]/[0.05]" />
        <p className="px-4 py-[18px] text-center text-[14px] text-[#767676]">
          {COMMENT_LOGIN_REQUIRED_MESSAGE}
        </p>
      </div>
    );
  }

  if (!isCompact) {
    return (
      <div
        className="flex-shrink-0 bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="h-px bg-[#191919]/[0.05]" />
        {editBanner}
        <ComposerRow
          currentUser={currentUser}
          placeholder={placeholder}
          text={text}
          isSubmitting={isSubmitting}
          canSubmit={canSubmit}
          showActions={false}
          onChangeText={setText}
          onSubmit={handleSubmit}
        />
      </div>
    );
  }

  return (
    <>
      {/* 트리거 — 컴포저가 열려 있는 동안(composing) 완전히 감춘다. 소비처의 fixed bottom:0
          래퍼 안에 그대로 남아 자리만 차지하고, 실제 편집은 아래 오버레이가 담당한다. */}
      <div
        className="flex-shrink-0 bg-white"
        style={{
          display: composing ? 'none' : undefined,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="h-px bg-[#191919]/[0.05]" />
        {editBanner}
        <ComposerRow
          currentUser={currentUser}
          placeholder={placeholder}
          text={text}
          isSubmitting={isSubmitting}
          canSubmit={canSubmit}
          showActions={false}
          onChangeText={setText}
          onSubmit={handleSubmit}
          inputProps={{
            readOnly: true,
            onPointerDown: (e) => {
              e.preventDefault();
              openComposer();
            },
          }}
        />
      </div>

      {composing &&
        createPortal(
          // 바깥 컨테이너는 항상 화면 전체(inset:0)로 고정한다 — visualViewport 값에 절대 묶지 않는다.
          // iOS/Android 모두 브라우저 챙(주소창)이 드래그·스크롤에 반응해 키보드와 무관하게
          // visualViewport.height를 바꾸는데, 컨테이너 전체를 그 값에 바인딩하면 딤 배경까지 함께
          // 쪼그라들어 화면 위쪽으로 붙어버리는 회귀가 실제로 있었다. 그래서 딤 배경은 항상 전체
          // 화면을 고정 커버하고, 입력바만 아래(paddingBottom)에서 키보드 위치를 따라간다.
          <div
            ref={overlayContainerRef}
            className="fixed inset-0"
            style={{ zIndex: COMPOSER_Z_INDEX, touchAction: 'none' }}
          >
            {/* 딤 배경 — 항상 화면 전체를 덮는다. 탭하면 (a) 배경이 잠겨 있음을 시각적으로 알리고
                (b) input을 blur해 키보드를 확실히 닫는다. */}
            <div
              className="absolute inset-0 bg-black/50"
              onPointerDown={(e) => {
                e.preventDefault();
                // 딤이 사라진 뒤 같은 탭의 click이 아래 시트 백드롭에 떨어져 시트까지 닫힌다
                swallowNextClick();
                overlayRef.current?.blur();
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 bg-white"
              style={{
                // translateY로 박스 전체를 밀어올리면 계산이 살짝 어긋날 때 박스 아래쪽에 dim이
                // 비치는 틈이 생긴다(iOS에서 실제로 확인됨). 대신 박스는 항상 화면 진짜 바닥까지
                // 늘어뜨려 두고(bottom:0, transform 없음) paddingBottom으로 안쪽 여백만 키워
                // 콘텐츠를 밀어올린다 — 흰 배경이 항상 화면 바닥까지 이어지므로(남는 여백은 키보드에
                // 가려 안 보일 뿐) 절대 dim이 비쳐 보이지 않는다.
                paddingBottom:
                  inset > 0 ? inset : 'env(safe-area-inset-bottom)',
              }}
            >
              <div className="h-px bg-[#191919]/[0.05]" />
              <ComposerRow
                currentUser={currentUser}
                placeholder={placeholder}
                text={text}
                isSubmitting={isSubmitting}
                canSubmit={canSubmit}
                showActions
                onChangeText={setText}
                onSubmit={handleSubmit}
                inputRef={overlayRef}
                inputProps={{ onBlur: closeComposer }}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
