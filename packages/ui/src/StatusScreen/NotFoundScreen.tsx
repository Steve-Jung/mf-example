import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { StatusScreen } from '.';

function ro(word: string): string {
  const last = word.charCodeAt(word.length - 1);
  if (last >= 0xac00 && last <= 0xd7a3) {
    const batchim = (last - 0xac00) % 28;
    // ㄹ 받침은 '로'를 쓴다
    return batchim === 0 || batchim === 8 ? `${word}로` : `${word}으로`;
  }
  // 숫자는 읽는 소리로 받침을 정한다(0 영, 3 삼, 6 육은 받침)
  return /[036]$/.test(word) ? `${word}으로` : `${word}로`;
}

const SERVICES = [
  { prefix: '/demo2', label: 'demo2', href: '/demo2' },
  { prefix: '/demo1', label: 'demo1', href: '/demo1' },
];

function getService(pathname: string) {
  return (
    SERVICES.find(
      (s) => pathname === s.prefix || pathname.startsWith(s.prefix + '/'),
    ) ?? {
      label: 'shell',
      href: '/',
    }
  );
}

interface NotFoundScreenProps {
  actions?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  }[];
  frozenPathname?: string;
  visible?: boolean;
}

export function NotFoundScreen({
  actions,
  frozenPathname,
  visible,
}: NotFoundScreenProps) {
  const navigate = useNavigate();
  const { pathname: livePathname } = useLocation();
  const pathname = frozenPathname ?? livePathname;
  const [navigating, setNavigating] = useState(false);

  const { label, href } = getService(pathname);

  if (actions) {
    const [primary, ...rest] = actions;
    return (
      <StatusScreen
        title="페이지를 찾을 수 없어요"
        description={
          '주소가 바뀌었거나 삭제된 페이지예요.\n입력하신 주소가 정확한지 확인해주세요.'
        }
        primaryAction={primary}
        secondary={
          rest.length > 0 ? (
            <button
              type="button"
              onClick={rest[0].onClick}
              className="text-[14px] font-medium text-[#767676]"
            >
              {rest[0].label}
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <StatusScreen
      title="페이지를 찾을 수 없어요"
      description={
        '주소가 바뀌었거나 삭제된 페이지예요.\n입력하신 주소가 정확한지 확인해주세요.'
      }
      primaryAction={{
        label: `${ro(label)} 돌아가기`,
        disabled: navigating,
        onClick: () => {
          setNavigating(true);
          navigate(href);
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
