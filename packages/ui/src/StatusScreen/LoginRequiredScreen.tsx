import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusScreen } from '.';
import { buildLoginHref, useCurrentPathForHref } from '../utils/loginHref';

interface LoginRequiredScreenProps {
  redirectTo?: string;
  visible?: boolean;
}

export function LoginRequiredScreen({
  redirectTo,
  visible,
}: LoginRequiredScreenProps) {
  const navigate = useNavigate();
  const currentPath = useCurrentPathForHref();
  const [navigating, setNavigating] = useState(false);

  const from = redirectTo ?? currentPath;
  const loginHref = buildLoginHref(from);

  return (
    <StatusScreen
      title="접근할 수 없는 페이지에요"
      description="승인된 사용자만 접근할 수 있는 페이지에요."
      primaryAction={{
        label: '로그인 하러가기',
        disabled: navigating,
        onClick: () => {
          setNavigating(true);
          navigate(loginHref, { replace: true });
        },
      }}
      secondary={
        <button
          type="button"
          onClick={() => {
            setNavigating(true);
            navigate(-1);
          }}
          disabled={navigating}
          className="text-[14px] font-medium text-[#767676] disabled:opacity-40"
        >
          뒤로가기
        </button>
      }
    />
  );
}
