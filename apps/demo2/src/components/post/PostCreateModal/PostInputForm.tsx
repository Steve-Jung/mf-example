import { createPortal } from 'react-dom';
import { showToast } from '@mf-project/ui';
import LocationCard from './fields/LocationCard';
import PhotoUploadField from './fields/PhotoUploadField';
import CategoryField from './fields/CategoryField';
import CategorySearchPage from './fields/CategorySearchPage';
import TechniqueBaitField from './fields/TechniqueBaitField';
import LureColorField from './fields/LureColorField';
import SizeCountField from './fields/SizeCountField';
import NoteField from './fields/NoteField';
import SubmitButton from './SubmitButton';
import { usePostForm } from './usePostForm';
import type { PostFormData } from './types';

export type { PostFormData } from './types';

export interface PostInputFormProps {
  pointName?: string | null;
  locationAddress?: string | null;
  locationGps?: string;
  /** 미끼 색상 팔레트/추천 카테고리 판정에 쓰이는 상품 locationType(바다/강/댐/저수지/민물) */
  locationType?: string | null;
  seaName?: string | null;
  onLocationEdit?: () => void;
  onSubmit?: (data: PostFormData) => void;
  /** 제출 진행 중 — 버튼+모든 필드 비활성화 */
  disabled?: boolean;
  className?: string;
  /**
   * 등록 버튼을 렌더할 실제 fixed 포탈 타깃(index.tsx 소유).
   * 미지정 시(예: 독립 사용) 폼 내부에 그대로 렌더 — Sheet 밖에서 쓰지 않는 경우를 위한 안전장치.
   */
  submitPortalEl?: HTMLElement | null;
  /** 카테고리검색 페이지 열림 상태 — 헤더 타이틀·뒤로가기를 index.tsx의 headerSlot이 공유해서 제어한다 */
  searchOpen: boolean;
  onSearchOpenChange: (open: boolean) => void;
  /** 수정 모드 프리필 — 게시물 상세 로드 완료 시 1회 반영 */
  initialForm?: PostFormData;
  /** 하단 버튼 라벨 — 기본 "게시물 등록하기", 수정 모드는 "게시물 수정하기" */
  submitLabel?: string;
}

/**
 * 하단 고정 등록 버튼의 실측 높이(pt12+h48+pb12=72) — PointDetailSheetFrame.tsx와 동일 상수.
 * safe-area 여백은 SheetFragment 컨테이너가 이미 갖고 있어 여기서 더하지 않는다.
 */
const SUBMIT_BUTTON_SPACE_STYLE = {
  paddingBottom: '72px',
};

const PostInputForm = ({
  pointName,
  locationAddress,
  locationGps,
  locationType,
  seaName,
  onLocationEdit,
  onSubmit,
  disabled = false,
  className,
  submitPortalEl,
  searchOpen,
  onSearchOpenChange,
  initialForm,
  submitLabel,
}: PostInputFormProps) => {
  const {
    form,
    setFieldRef,
    setPhotos,
    setCategory,
    setCatchMethod,
    setBait,
    setLureColor,
    setSizeInCm,
    setCountInCategory,
    setNote,
    isValid,
    focusInvalidField,
  } = usePostForm(initialForm);

  const handleValidSubmit = () => onSubmit?.(form);
  const handleInvalidSubmit = () => {
    showToast({ message: '필수 항목을 모두 입력해 주세요.' });
    focusInvalidField();
  };

  return (
    // 헤더(뒤로가기+타이틀)는 더 이상 여기 없다 — index.tsx가 SheetFragment의 headerSlot(드래그 핸들
    // 영역)에 렌더한다. 여기는 스크롤되는 콘텐츠 영역 하나만 책임진다.
    <div
      className={['relative h-full bg-white overflow-hidden', className].join(
        ' ',
      )}
    >
      <div className="h-full overflow-y-auto">
        <div
          className="flex flex-col gap-y-[24px] px-[20px] pt-[16px]"
          style={SUBMIT_BUTTON_SPACE_STYLE}
        >
          <LocationCard
            pointName={pointName}
            address={locationAddress}
            gpsText={locationGps}
            onEdit={onLocationEdit}
          />

          <PhotoUploadField
            photos={form.photos}
            onChange={setPhotos}
            fieldRef={setFieldRef('photos')}
            disabled={disabled}
          />

          <CategoryField
            category={form.category}
            onOpenSearch={() => onSearchOpenChange(true)}
            fieldRef={setFieldRef('category')}
            disabled={disabled}
          />

          <TechniqueBaitField
            catchMethod={form.catchMethod}
            baitDetail={form.baitDetail}
            onCatchMethodChange={setCatchMethod}
            onBaitChange={setBait}
            fieldRef={setFieldRef('catchMethod')}
            disabled={disabled}
          />

          {form.baitCategory === '옵션 A' && (
            <LureColorField
              locationType={locationType}
              selected={form.lureColor}
              onSelect={setLureColor}
              disabled={disabled}
              fieldRef={setFieldRef('lureColor')}
            />
          )}

          <SizeCountField
            sizeInCm={form.sizeInCm}
            countInCategory={form.countInCategory}
            onSizeChange={setSizeInCm}
            onCountChange={setCountInCategory}
            fieldRef={setFieldRef('sizeInCm')}
            disabled={disabled}
          />

          <NoteField
            note={form.note}
            onChange={setNote}
            fieldRef={setFieldRef('note')}
            disabled={disabled}
          />
        </div>
      </div>

      {/*
       * 등록 버튼 — submitPortalEl이 있으면(정상 경로) SheetFragment 밖 진짜 position:fixed 레이어로
       * 포탈한다. Sheet.Container의 transform 때문에 폼 내부에 그대로 두면 화면 하단에 고정되지 않는다.
       */}
      {submitPortalEl ? (
        createPortal(
          <SubmitButton
            isValid={isValid}
            disabled={disabled}
            onValidSubmit={handleValidSubmit}
            onInvalidSubmit={handleInvalidSubmit}
            label={submitLabel}
          />,
          submitPortalEl,
        )
      ) : (
        <SubmitButton
          isValid={isValid}
          disabled={disabled}
          onValidSubmit={handleValidSubmit}
          onInvalidSubmit={handleInvalidSubmit}
          label={submitLabel}
        />
      )}

      {/* 카테고리검색 페이지 — 우→좌 슬라이드 오버레이 (히스토리 미변경). 타이틀/뒤로가기는 공유 headerSlot이 담당. */}
      <CategorySearchPage
        isOpen={searchOpen}
        address={locationAddress}
        seaName={seaName}
        onSelect={(category) => {
          setCategory(category);
          onSearchOpenChange(false);
        }}
      />
    </div>
  );
};

export default PostInputForm;
