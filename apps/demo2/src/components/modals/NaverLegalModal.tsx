import useModalStore from '@/store/useModalStore';

interface NaverLegalModalProps {
  url: string;
}

const NaverLegalModal = ({ url }: NaverLegalModalProps) => {
  const closeModal = useModalStore((state) => state.closeModal);

  return (
    <div className="naver-legal-modal" role="dialog" aria-modal="true" aria-label="네이버 지도 법적공지">
      <div className="naver-legal-modal__header">
        <span className="naver-legal-modal__title">법적공지</span>
        <button
          type="button"
          className="naver-legal-modal__close"
          aria-label="닫기"
          onClick={() => closeModal('naver-legal-modal')}
        >
          ✕
        </button>
      </div>
      <div className="naver-legal-modal__body">
        <iframe
          src={url}
          className="naver-legal-modal__iframe"
          title="네이버 지도 법적공지"
        />
      </div>
    </div>
  );
};

export default NaverLegalModal;
