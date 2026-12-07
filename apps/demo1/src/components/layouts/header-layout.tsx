'use client';
import { useHeaderStore } from '@/store';
import { useEventHandler } from '@/hooks/useEventHandler';
import { useShare } from '@mf-project/linking';
import { showToast } from '@mf-project/ui';
import { icClose } from '@/constants/images';
import icBackPng from '@img/ic_back.png';
import icBlueBookmarkSvg from '@img/ic_blue_bookmark.svg';
import icBookmarkSvg from '@img/ic_bookmark.svg';
import icShareSvg from '@img/ic_share.svg';

export default function Header() {
  const { onBack: goBack, onClose: goClose } = useEventHandler();
  const share = useShare({
    onCopied: () => showToast({ message: '클립보드에 복사되었습니다.' }),
  });
  const {
    isShow,
    isBack,
    isShare,
    isBookmark,
    isFavorite,
    isClose,
    onBack,
    onClose,
    onBookmark,
    shareTitle,
    shareUrl,
  } = useHeaderStore();

  // hooks 호출 이후 early return — Shell MFE 모드에서는 공통 헤더를 Shell이 제공
  if (typeof window !== 'undefined' && (window as any).__MF_PROJECT_SHELL__)
    return null;

  function handlerBack() {
    if (!!onBack && typeof onBack === 'function') onBack();
    else goBack();
  }

  function handlerClose() {
    if (!!onClose && typeof onClose === 'function') onClose();
    else goClose(1);
  }

  return (
    isShow && (
      <div
        id="mobile-top-navi"
        className="fixed top-0 left-0 right-0 z-[150] bg-background"
      >
        <div
          className="relative flex items-center py-2 pr-3"
          style={{ minHeight: '60px' }}
        >
          {isBack && (
            <div className="flex-none flex gap-2 items-center">
              <button
                type="button"
                className="inline-block px-[21px] py-3"
                onClick={handlerBack}
              >
                <img
                  src={icBackPng}
                  className="w-[12px] block mx-auto"
                  alt="back"
                />
                <span className="sr-only">뒤로</span>
              </button>
            </div>
          )}
          <div className="flex-none flex ml-auto">
            <div className="flex items-center">
              {isShare && (
                <button
                  className="block p-3 relative"
                  onClick={() =>
                    share({
                      kind: 'page',
                      path: `demo1/${shareUrl.replace(/^\/+/, '')}`,
                      title: shareTitle,
                    })
                  }
                >
                  <img
                    src={icShareSvg}
                    className="w-[17px] block mx-auto"
                    alt="share"
                  />
                  <span className="sr-only">공유</span>
                </button>
              )}
              {isBookmark && onBookmark && (
                <button className="block p-3 relative" onClick={onBookmark}>
                  {isFavorite ? (
                    <img
                      src={icBlueBookmarkSvg}
                      className="w-[14px] block mx-auto"
                      alt="bookmark"
                    />
                  ) : (
                    <img
                      src={icBookmarkSvg}
                      className="w-[14px] block mx-auto"
                      alt="bookmark"
                    />
                  )}
                  <span className="sr-only">북마크</span>
                </button>
              )}
              {isClose && (
                <button className="block p-3 relative" onClick={handlerClose}>
                  <img
                    src={icClose}
                    className="w-4 block mx-auto"
                    alt="close"
                  />
                  <span className="sr-only">닫기</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  );
}
