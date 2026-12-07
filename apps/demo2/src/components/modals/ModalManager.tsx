import useModalStore from '@/store/useModalStore';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ModalManager = () => {
  const modals = useModalStore((state) => state.modals);
  const closeModal = useModalStore((state) => state.closeModal);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (modals.size > 0) {
      document.body.style.overflow = 'hidden';
      document.getElementById('modal-root')?.classList.add('open');
    }
    return () => {
      document.body.style.overflow = 'auto';
      document.getElementById('modal-root')?.classList.remove('open');
    };
  }, [modals.size]);

  if (!mounted) return null;

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return null;

  return createPortal(
    <>
      {Array.from(modals.entries()).map(([id, { component: Component, props }]) => (
        <div
          key={id}
          id={id}
          className="modal-wrapper"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeModal(id);
            }
          }}
        >
          <Component {...props} />
        </div>
      ))}
    </>,
    modalRoot,
  );
};

export default ModalManager;
