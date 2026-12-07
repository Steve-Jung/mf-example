import { useEffect } from 'react';
import { useState } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { ActionSheet } from '@mf-project/ui';
import { showToast } from '@mf-project/ui';
import { useQueryModal } from '@mf-project/ui';
import { MyPageSubPageHeader } from '../MyPageSubPageHeader';
import { SubPageBottomBar } from '../SubPageBottomBar';
import { BottomBarButton } from '../SubPageBottomBar';
import { WithdrawConfirmModal } from './WithdrawConfirmModal';
import { DIRECT_INPUT_REASON } from './useWithdraw';
import { useWithdrawReasons } from './useWithdraw';
import { useWithdrawUser } from './useWithdraw';

const DETAIL_MAX_LENGTH = 200;

function IcChevronDown() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10.0012 13.3333C10.2223 13.3333 10.4342 13.2455 10.5904 13.0892L15.5904 8.0892C15.9159 7.76376 15.9159 7.23625 15.5904 6.91081C15.265 6.58537 14.7375 6.58537 14.412 6.91081L10.0012 11.3216L5.59043 6.91081C5.26499 6.58537 4.73748 6.58537 4.41205 6.91081C4.08661 7.23625 4.08661 7.76376 4.41205 8.0892L9.41205 13.0892L9.47308 13.1445C9.62138 13.2661 9.80783 13.3333 10.0012 13.3333Z"
        fill="#1A1A1A"
      />
    </svg>
  );
}

function RadioMark({ checked }: { checked: boolean }) {
  return (
    <span
      className={`flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-full ${
        checked ? 'bg-[#32008C]' : 'border-[1.5px] border-[#E0E0E0]'
      }`}
    >
      {checked && <span className="h-[9px] w-[9px] rounded-full bg-white" />}
    </span>
  );
}

export default function WithdrawPage() {
  const navigate = useNavigate();
  const { data: categories } = useWithdrawReasons();
  const withdraw = useWithdrawUser();

  const categorySheet = useQueryModal('wcat');
  const confirmModal = useQueryModal('wconfirm');

  const [category, setCategory] = useState('');
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');

  // 목록이 도착하기 전엔 고를 수 있는 카테고리가 없다 — 첫 항목을 기본 선택한다
  useEffect(() => {
    if (category || !categories?.length) return;
    setCategory(categories[0].category);
  }, [categories, category]);

  const reasons =
    categories?.find((item) => item.category === category)?.reasons ?? [];

  // 케이스 변경 시 선택 사유와 직접 입력란을 모두 비운다
  const handleSelectCategory = (next: string) => {
    categorySheet.close();
    if (next === category) return;
    setCategory(next);
    setReason('');
    setDetail('');
  };

  const isDirectInput = reason === DIRECT_INPUT_REASON;
  const canSubmit = reason !== '' && (!isDirectInput || detail.trim() !== '');

  const handleWithdraw = () => {
    if (withdraw.isPending) return;

    withdraw.mutate(
      {
        category,
        reason,
        reasonDetail: isDirectInput ? detail.trim() : undefined,
      },
      {
        // 실패해도 HTTP 200으로 내려온다 — message로 판정해야 한다
        onSuccess: (res) => {
          if (res.message !== 'ok') {
            confirmModal.close();
            showToast({ message: res.message || '탈퇴에 실패했습니다.' });
            return;
          }
          navigate('/mypage/withdraw/done', { replace: true });
        },
        onError: () => {
          confirmModal.close();
          showToast({
            message: '탈퇴에 실패했습니다. 잠시 후 다시 시도해 주세요.',
          });
        },
      },
    );
  };

  return (
    <div className="flex h-full flex-col bg-[#FFFFFF]">
      <MyPageSubPageHeader title="회원탈퇴" />

      <div className="flex-1 overflow-y-auto">
        <p className="px-[20px] pt-[24px] text-[21px] font-semibold leading-[25px] tracking-[-0.63px] text-[#363636]">
          이용에 불편을 드려 죄송합니다.
          <br />
          소중한 정보를 토대로 개선해 볼게요.
        </p>

        <button
          type="button"
          onClick={() => categorySheet.open()}
          className="mx-[20px] mt-[24px] flex h-[52px] w-[calc(100%-40px)] items-center justify-between rounded-[4px] bg-[#EAEAEF] px-[16px]"
        >
          <span className="text-[16px] font-medium leading-[19px] tracking-[-0.32px] text-[#363636]">
            {category}
          </span>
          <IcChevronDown />
        </button>

        <div className="mt-[12px]">
          {reasons.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setReason(item)}
              className="flex h-[45px] w-full items-center gap-[12px] px-[24px] text-left"
            >
              <RadioMark checked={reason === item} />
              <span className="text-[15px] font-medium leading-[18px] tracking-[-0.3px] text-[#363636]">
                {item}
              </span>
            </button>
          ))}
        </div>

        {isDirectInput && (
          <textarea
            value={detail}
            onChange={(e) =>
              setDetail(e.target.value.slice(0, DETAIL_MAX_LENGTH))
            }
            maxLength={DETAIL_MAX_LENGTH}
            placeholder="불편사항을 입력해 주세요."
            className="mx-[24px] mt-[8px] h-[120px] w-[calc(100%-48px)] resize-none rounded-[4px] border border-[#8589A0] bg-transparent px-[16px] py-[14px] text-[15px] font-medium leading-[18px] tracking-[-0.3px] text-[#363636] placeholder:text-[#AAAAAA] focus:outline-none"
          />
        )}

        <div className="h-[24px]" />
      </div>

      <SubPageBottomBar>
        <BottomBarButton
          label="탈퇴취소"
          variant="secondary"
          onClick={() => navigate(-1)}
        />
        <BottomBarButton
          label="탈퇴하기"
          disabled={!canSubmit}
          onClick={() => confirmModal.open()}
        />
      </SubPageBottomBar>

      <ActionSheet
        isOpen={categorySheet.isOpen}
        onClose={categorySheet.close}
        title="탈퇴 사유"
        options={(categories ?? []).map((item) => ({
          id: item.category,
          label: item.category,
          selected: item.category === category,
        }))}
        onSelect={handleSelectCategory}
      />

      <WithdrawConfirmModal
        isOpen={confirmModal.isOpen}
        pending={withdraw.isPending}
        onCancel={confirmModal.close}
        onConfirm={handleWithdraw}
      />
    </div>
  );
}
