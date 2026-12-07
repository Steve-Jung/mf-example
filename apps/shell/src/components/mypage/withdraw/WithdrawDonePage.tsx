import { useEffect } from 'react';
import { useRef } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { authApi } from '@mf-project/auth';
import withdrawDoneImage from '@img/myPage/withdraw-done.webp';

export default function WithdrawDonePage() {
  const navigate = useNavigate();
  const clearedRef = useRef(false);

  // 이 화면에 닿은 시점에 계정은 이미 사라졌다 — 죽은 토큰으로 마이페이지가 열리면 안 된다
  useEffect(() => {
    if (clearedRef.current) return;
    clearedRef.current = true;
    authApi.logout();
  }, []);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#FFFFFF] pb-safe-bottom pt-safe-top">
      {/* absolute는 padding box 기준이라 루트 pb만으로는 안 밀린다 — 이미지도 같은 토큰을 직접 쓴다 */}
      <img
        src={withdrawDoneImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-safe-bottom left-1/2 w-full max-w-[393px] -translate-x-1/2"
      />

      <div className="min-h-[40px] flex-[277_1_0]" />

      <div className="relative flex shrink-0 flex-col items-center px-[20px] text-center">
        <p className="text-[21px] font-semibold leading-[25px] tracking-[-0.63px] text-[#363636]">
          탈퇴가 완료됐습니다
        </p>
        <p className="mt-[10px] text-[15px] font-medium leading-[18px] text-[#AAAAAA]">
          그동안 MF Project과 함께해주셔서 감사해요.
          <br />
          좋은 조건에 언제든 다시 만나요.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login', { replace: true })}
          className="mt-[20px] h-[48px] rounded-[4px] bg-[#32008C] px-[20px] text-[15px] font-semibold leading-[18px] tracking-[-0.3px] text-white"
        >
          로그인 화면으로
        </button>
      </div>

      <div className="min-h-0 flex-[372_1_0]" />
    </div>
  );
}
