import useModalVisible from '@/hooks/useModalVisible';
import { useAppNavigate } from '@/utils/app-navigation';

interface ModalRefFragmentProps {
  children: React.ReactNode;
}

const ModalRefFragment = ({ children }: ModalRefFragmentProps) => {
  const navigate = useAppNavigate();
  const { modalContainerRef } = useModalVisible(() => navigate(-1));

  return (
    <div ref={modalContainerRef} aria-labelledby="slide-over-title" role="dialog" aria-modal="true" className="modal-ref-fragment">
      {children}
    </div>
  );
};

export default ModalRefFragment;
