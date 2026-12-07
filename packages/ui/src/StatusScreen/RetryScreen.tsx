import { useState } from 'react';
import { StatusScreen } from '.';
import { IcSpinner } from '../icons/IcSpinner';

interface RetryScreenProps {
  onRetry: () => void;
  onBack?: () => void;
  title?: string;
  description?: string;
  retrying?: boolean;
  visible?: boolean;
}

export function RetryScreen({
  onRetry,
  onBack,
  title = '잠시 후 다시 시도해 주세요',
  description = '연결이 원활하지 않아요.\n잠시 후 다시 시도해 주세요.',
  retrying = false,
  visible,
}: RetryScreenProps) {
  const [backDisabled, setBackDisabled] = useState(false);

  // 클릭 후 onBack이 undefined로 바뀌어도 버튼은 disabled 상태로 유지
  const showBack = !!onBack || backDisabled;

  const handleBack = () => {
    setBackDisabled(true);
    onBack?.();
  };

  return (
    <StatusScreen
      title={title}
      description={description}
      secondary={
        <div className="mt-4 flex flex-col items-center">
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying || backDisabled}
            className="w-[145px] h-12 bg-[#32008C] text-white text-[15px] font-semibold leading-[18px] tracking-[-0.02em] rounded disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {retrying && (
              <IcSpinner
                width={16}
                height={16}
                stroke="white"
                className="flex-shrink-0"
              />
            )}
            {retrying ? '다시 시도 중…' : '다시 시도'}
          </button>
          {showBack && (
            <button
              type="button"
              onClick={handleBack}
              disabled={backDisabled}
              className="mt-4 text-[14px] font-medium text-[#767676] disabled:opacity-40"
            >
              뒤로가기
            </button>
          )}
        </div>
      }
    />
  );
}
