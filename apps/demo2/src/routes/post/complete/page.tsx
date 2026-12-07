import { useEffect, useRef } from 'react';
import { StatusScreen } from '@mf-project/ui';
import usePostSubmitStore from '@/store/usePostSubmitStore';
import ClockIcon from '@/components/post/PostCreateModal/ClockIcon';
import { useAppNavigate } from '@/utils/app-navigation';

/**
 * 게시물 등록 완료 페이지 — NotFound/점검/권한필요 화면과 동일한 StatusScreen 패턴을 쓰는
 * 진짜 URL 라우트(PostCreateModal 내부 phase 전환이 아님).
 *
 * 실제 업로드/mutation과 "3초 후 자동 복귀" 타이머는 PostCreateModal(지도 레이아웃
 * 레벨에 상시 마운트)이 소유한다 — 이 페이지는 복귀 시점에 언마운트되는 컴포넌트라 그
 * 타이밍의 navigate를 여기서 직접 하면 라우터 상태가 꼬일 수 있어 옮겼다. 이 페이지는
 * usePostSubmitStore의 진행 상태(submitting/success/error)만 구독해 순수하게 그린다.
 * 제출이 없는 상태로 직접 이 URL에 진입하면(새로고침 등) 지도로 돌려보낸다.
 */
export default function PostCompletePage() {
  const navigate = useAppNavigate();
  const phase = usePostSubmitStore((s) => s.phase);
  const submitMode = usePostSubmitStore((s) => s.submitMode);
  const errorMessage = usePostSubmitStore((s) => s.errorMessage);
  const isSubmitting = phase === 'submitting';
  const isError = phase === 'error';
  const isEdit = submitMode === 'edit';

  const content = isError
    ? {
        title: isEdit ? '게시물 수정에 실패했어요' : '게시물 등록에 실패했어요',
        description: errorMessage,
        hint: '3초 후 자동으로 이전 화면으로 이동합니다.',
      }
    : isSubmitting
      ? {
          title: isEdit ? '게시물 수정중입니다' : '게시물 등록중입니다',
          description: '잠시만 기다려주세요.',
          hint: '등록이 완료되면 자동으로 안내해드려요.',
        }
      : {
          title: isEdit ? '게시물을 수정했어요' : '게시물을 등록했어요',
          description: isEdit
            ? '수정하시느라 수고하셨어요!\n지도와 새소식에 반영됐어요.'
            : '지도와 새소식에 공유됐어요.\n어친들과 오늘의 손맛을 나눠보세요.',
          hint: '이 창은 3초 후 자동으로 닫힙니다.',
        };

  // "마운트 시점에 이미 idle"(직접 URL 접근/새로고침)일 때만 지도로 돌려보낸다.
  // phase가 이후 submitting→success/error→idle로 "정상 전환"되는 것에는 반응하지 않는다 —
  // 그 복귀(navigate + 검색스트링 복원)는 PostCreateModal의 success/error 이펙트가 전담한다.
  // 예전엔 이 이펙트가 idle로의 모든 전환에 반응해서, 그 이펙트가 올바른 URL로 막 복원한
  // 직후 이 페이지가 아직(라우트 전환 지연 등으로) 완전히 언마운트되지 않은 순간에 무검색
  // navigate('/')를 한 번 더 쏴서 복원 결과를 덮어써버리는 레이스가 있었다.
  const wasIdleAtMountRef = useRef(phase === 'idle');
  useEffect(() => {
    if (wasIdleAtMountRef.current) {
      navigate('/', { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'idle') return null;

  return (
    // StatusScreen 내부는 `absolute inset-0`라 "포지션 잡힌 조상"의 실제 크기를 그대로 물려받는다.
    // 이 페이지가 렌더되는 routes/layout.tsx의 <Outlet/> 래퍼는 position:relative이지만 내부가
    // 전부 absolute라 부모 높이에 기여하는 콘텐츠가 없어 사실상 0에 가깝게 collapse된다 —
    // fixed는 조상 크기와 무관하게 뷰포트 기준으로 스스로 사이즈를 확보하므로 이 문제를 우회한다.
    <div className="fixed inset-0 z-[200]">
      <StatusScreen
        title={content.title}
        description={content.description}
        secondary={
          <div className="flex items-center justify-center gap-x-[4px]">
            {isSubmitting ? (
              <svg
                className="animate-spin"
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle
                  cx="9"
                  cy="9"
                  r="7.5"
                  stroke="#E1E8F1"
                  strokeWidth="2"
                />
                <path
                  d="M9 1.5C13.1421 1.5 16.5 4.85786 16.5 9"
                  stroke="#32008C"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <ClockIcon />
            )}
            <p className="text-[15px] font-medium text-[#AAAAAA]">
              {content.hint}
            </p>
          </div>
        }
      />
    </div>
  );
}
