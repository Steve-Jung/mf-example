'use client';
import { useConfirmModalStore } from '@/store';
import { icClose } from '@/constants/images';

export default function ConfirmModal() {
  const { isShow, title, desc, cancelClick, okClick, close } = useConfirmModalStore();

  // 취소 핸들러
  const handleCancel = () => {
    cancelClick?.();
    close();
  };

  // 확인 핸들러
  const handleOk = () => {
    okClick?.();
    close();
  };

  return (
    <div className={`modal bsModal fixed top-0 left-1/2 -translate-x-1/2 w-full h-full ${isShow && 'on'}`}>
      <div className='dimmer fixed w-full h-full top-0 left-0 z-[99] bg-black bg-opacity-70'></div>
      <div className='absolute left-0 bottom-0 z-[100] w-full bg-white rounded-t-[22px] overflow-hidden'>
        <div className='relative max-h-[58vh] overflow-y-auto'>
          <div className='sticky top-0 flex items-center justify-between bg-white pr-[23px] pt-[30px] pb-5'>
            <p className='pl-[23px] text-[19px] font-bold text-gray-900'>{title}</p>
            <button className='ml-auto p-1' onClick={close}>
              <img src={icClose} className='w-4 block mx-auto' alt='' width={100} height={100} />
              <span className='sr-only'>팝업 닫기</span>
            </button>
          </div>
          <div className='px-[18px] py-4'>
            <div className='flex flex-col gap-8'>
              <div>
                <p className='ml-1 mb-3 text-[15px] font-semibold text-gray-900'>{desc}</p>
              </div>
            </div>
          </div>
          <div className='bsModal-foot sticky left-0 right-0 bottom-0 px-8 pt-4 pb-10 bg-white'>
            <div className='flex flex-row gap-2 w-full'>
              <button className='block w-2/3 max-w-[237px] mx-auto btn btn-sm btn-ghost-gray rounded-full' onClick={handleCancel}>
                아니오
              </button>
              <button className='block w-2/3 max-w-[237px] mx-auto btn btn-sm btn-fill-gray rounded-full' onClick={handleOk}>
                확인
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
