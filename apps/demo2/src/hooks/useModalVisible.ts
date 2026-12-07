import { useCallback, useEffect, useRef } from 'react';

const DRAG_THRESHOLD = 5;

const CLICK_OUTSIDE_IGNORE_SELECTORS = [
  '.marker',
  '.react-modal-sheet-root',
  '.modal-ref-fragment',
  '.modal-container',
  '.bookmark-marker',
  '.log-marker',
  '.item-marker',
  '.app-navigation',
];

const useModalVisible = (onClickOutsideCallback?: () => void) => {
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const mouseDownPos = useRef<{ x: number; y: number } | null>(null);

  const onMouseDown = useCallback((event: MouseEvent) => {
    mouseDownPos.current = { x: event.clientX, y: event.clientY };
  }, []);

  const onClickOutside = useCallback(
    (event: MouseEvent) => {
      if (mouseDownPos.current) {
        const dx = Math.abs(event.clientX - mouseDownPos.current.x);
        const dy = Math.abs(event.clientY - mouseDownPos.current.y);
        if (dx > DRAG_THRESHOLD || dy > DRAG_THRESHOLD) return;
      }

      if (
        event.target instanceof Element &&
        event.target.closest(CLICK_OUTSIDE_IGNORE_SELECTORS.join(', '))
      ) {
        return;
      }

      if (!document.body.contains(event.target as Node)) return;

      if (modalContainerRef.current && !modalContainerRef.current.contains(event.target as Node)) {
        onClickOutsideCallback?.();
      }
    },
    [onClickOutsideCallback],
  );

  useEffect(() => {
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('click', onClickOutside);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('click', onClickOutside);
    };
  }, [onMouseDown, onClickOutside]);

  return { modalContainerRef };
};

export default useModalVisible;
