import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ChevronRight,
  IcArrowLeft,
  IcCheck,
  IcCheckCircle,
} from '@mf-project/ui';
import type { AuthScene, PolicyItem } from './useLoginAuth';
import { hasPolicyDetail } from './policyContent';
import PolicyDetailScene from './PolicyDetailScene';

interface PolicySceneProps {
  authScene: AuthScene;
  agreeList: PolicyItem[];
  agreements: { policyId: number; isAgreed: boolean }[];
  selectedPolicy: PolicyItem | null;
  isJoinConfirmEnabled: boolean;
  handleJoinConfirm: () => void;
  handleCancelPolicy: () => void;
  handleToggleAgree: (id: number, checked: boolean) => void;
  handleToggleAllAgree: (checked: boolean) => void;
  handleViewPolicy: (item: PolicyItem) => void;
  handleBackFromPolicyDetail: () => void;
  handleAgreeAndBack: () => void;
}

const SLIDE_DURATION = 0.32;
// 상세가 덮는 동안 목록이 살짝 밀려나야 뒤에 남아있다는 느낌이 든다
const LIST_PARALLAX = '-25%';

export default function PolicyScene({
  authScene,
  agreeList,
  agreements,
  selectedPolicy,
  isJoinConfirmEnabled,
  handleJoinConfirm,
  handleCancelPolicy,
  handleToggleAgree,
  handleToggleAllAgree,
  handleViewPolicy,
  handleBackFromPolicyDetail,
  handleAgreeAndBack,
}: PolicySceneProps) {
  const isDetailOpen = authScene === 'policy-detail';
  const listRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const [detailMounted, setDetailMounted] = useState(isDetailOpen);
  // 상세가 덮고 있는 동안 목록 문구가 반대편 씬 것으로 바뀌면 안 된다
  const [listScene, setListScene] = useState<AuthScene>(
    isDetailOpen ? 'policy-join' : authScene,
  );
  // 이탈 시 목록이 먼저 비워지는데 씬 페이드아웃(0.3s) 동안 이 화면이 남는다 —
  // 마지막 목록을 붙잡지 않으면 항목 없는 약관 화면이 그동안 보인다.
  const [latchedList, setLatchedList] = useState<PolicyItem[]>(agreeList);

  useEffect(() => {
    if (agreeList.length > 0) setLatchedList(agreeList);
  }, [agreeList]);
  // 닫는 순간 selectedPolicy가 null이 되므로 슬라이드아웃 동안 보여줄 값을 붙잡아둔다
  const [latchedPolicy, setLatchedPolicy] = useState<PolicyItem | null>(
    selectedPolicy,
  );

  useEffect(() => {
    if (selectedPolicy) setLatchedPolicy(selectedPolicy);
  }, [selectedPolicy]);

  useEffect(() => {
    if (isDetailOpen) setDetailMounted(true);
    else setListScene(authScene);
  }, [isDetailOpen, authScene]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const detail = detailRef.current;
    if (!list) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (isDetailOpen) {
      if (!detail) return;
      if (reduceMotion) {
        gsap.set(detail, { x: '0%' });
        gsap.set(list, { x: LIST_PARALLAX });
        return;
      }
      gsap.fromTo(
        detail,
        { x: '100%' },
        { x: '0%', duration: SLIDE_DURATION, ease: 'power3.out' },
      );
      gsap.to(list, {
        x: LIST_PARALLAX,
        duration: SLIDE_DURATION,
        ease: 'power3.out',
      });
      return;
    }

    if (!detailMounted) return;

    const unmount = () => setDetailMounted(false);
    if (reduceMotion) {
      gsap.set(list, { x: '0%' });
      unmount();
      return;
    }
    gsap.to(list, { x: '0%', duration: SLIDE_DURATION, ease: 'power3.in' });
    if (detail) {
      gsap.to(detail, {
        x: '100%',
        duration: SLIDE_DURATION,
        ease: 'power3.in',
        onComplete: unmount,
      });
    } else {
      unmount();
    }
  }, [isDetailOpen, detailMounted]);

  const allChecked =
    agreements.length > 0 && agreements.every((a) => a.isAgreed);
  const isChecked = (id: number) =>
    agreements.find((a) => a.policyId === id)?.isAgreed ?? false;

  return (
    // 오버레이가 불투명해지기 전 프레임에서 배경 영상이 비치면 글자가 읽히지 않는다
    <div className="relative flex flex-1 flex-col overflow-hidden bg-white">
      <div ref={listRef} className="flex flex-1 flex-col min-h-0">
        <div className="shrink-0 pt-safe-top">
          <div className="flex items-center gap-2 px-5 py-[10.5px]">
            <button
              type="button"
              className="-m-1 p-1"
              onClick={handleCancelPolicy}
              aria-label="뒤로가기"
            >
              <IcArrowLeft />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <p className="whitespace-pre-line px-5 pt-4 text-[21px] font-semibold leading-[25px] tracking-[-0.63px] text-gray-800">
            {listScene === 'policy-login'
              ? '서비스를 이용하려면\n변경된 약관에 동의가 필요해요'
              : 'MF Project 이용약관에\n동의해주세요'}
          </p>

          <div className="mt-6 flex flex-col gap-3 px-5 pb-6">
            <button
              type="button"
              className="flex items-center gap-3 rounded-[4px] bg-gray-100 px-4 py-4 text-left"
              onClick={() => handleToggleAllAgree(!allChecked)}
              aria-pressed={allChecked}
            >
              <IcCheckCircle
                filled={allChecked}
                fill={allChecked ? '#1A1A1A' : '#555555'}
              />
              <span
                className={`text-[17px] font-semibold leading-5 ${
                  allChecked ? 'text-gray-800' : 'text-[#555555]'
                }`}
              >
                약관 전체동의
              </span>
            </button>

            <div className="flex flex-col">
              {latchedList.map((item) => {
                const checked = isChecked(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-[4px] px-4 py-[10px]"
                  >
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      onClick={() => handleToggleAgree(item.id, !checked)}
                      aria-pressed={checked}
                    >
                      <span className="shrink-0">
                        <IcCheck fill={checked ? '#1A1A1A' : '#CCCCCC'} />
                      </span>
                      <span
                        className={`text-[15px] font-medium leading-[18px] tracking-[-0.3px] ${
                          checked ? 'text-gray-800' : 'text-gray-400'
                        }`}
                      >
                        ({item.isRequired ? '필수' : '선택'}) {item.title}
                      </span>
                    </button>
                    {hasPolicyDetail(item.content) && (
                      <button
                        type="button"
                        className="-m-2 shrink-0 p-2"
                        onClick={() => handleViewPolicy(item)}
                        aria-label={`${item.title} 자세히보기`}
                      >
                        <ChevronRight width={8} height={14} color="#CCCCCC" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="shrink-0 border-t border-black/[0.08] px-4 pt-3"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            className={`h-12 w-full rounded-[4px] text-[15px] font-semibold leading-[18px] tracking-[-0.3px] transition-colors ${
              isJoinConfirmEnabled
                ? 'bg-[#32008C] text-white'
                : 'bg-gray-200 text-gray-800'
            }`}
            disabled={!isJoinConfirmEnabled}
            onClick={handleJoinConfirm}
          >
            동의하고 계속하기
          </button>
        </div>
      </div>

      {detailMounted && latchedPolicy && (
        <div ref={detailRef} className="absolute inset-0">
          <PolicyDetailScene
            policy={latchedPolicy}
            onBack={handleBackFromPolicyDetail}
            onAgree={handleAgreeAndBack}
          />
        </div>
      )}
    </div>
  );
}
