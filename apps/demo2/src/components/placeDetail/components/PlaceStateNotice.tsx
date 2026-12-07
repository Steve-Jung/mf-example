import { IcSpinner } from '@mf-project/ui';
import type { PlaceDetailPlaceState } from '../types';

// 탭들이 port 미도착 상태를 같은 문구로 보여줘야 한 곳에서 소유한다.
interface PlaceStateNoticeProps {
  state: PlaceDetailPlaceState;
}

export default function PlaceStateNotice({ state }: PlaceStateNoticeProps) {
  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-[40px]">
        <p className="text-[14px] text-[#767676]">
          장소 정보를 불러오지 못했습니다
        </p>
        {state.onRetry && (
          <button
            type="button"
            onClick={state.onRetry}
            className="text-[14px] font-medium text-[#6433DF]"
          >
            다시 시도
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-[40px]">
      <IcSpinner width={24} height={24} stroke="#6433DF" />
    </div>
  );
}
