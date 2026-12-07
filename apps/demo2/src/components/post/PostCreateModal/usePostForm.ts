import { useEffect, useMemo, useRef, useState } from 'react';
import type { BaitCategoryKey } from '@/types/post';
import type {
  PostCategory,
  PostFormData,
  FieldKey,
  PhotoItem,
} from './types';
import { FIELD_ORDER } from './types';

const MIN_NOTE_LENGTH = 10;

/** 크기 — 숫자 + 소수점 1개. 소수점만 찍고 아직 자릿수를 안 친 입력 중간 상태('35.')도 유효로 본다 */
const SIZE_PATTERN = /^\d+(\.\d*)?$/;
/** 마릿수 — 정수만 */
const COUNT_PATTERN = /^\d+$/;

const isValidSize = (v: string) => SIZE_PATTERN.test(v) && Number(v) > 0;
const isValidCount = (v: string) => COUNT_PATTERN.test(v) && Number(v) > 0;

const INITIAL_FORM: PostFormData = {
  photos: [],
  category: null,
  catchMethod: null,
  baitCategory: null,
  baitDetail: null,
  lureColor: null,
  sizeInCm: '',
  countInCategory: '',
  note: '',
};

/**
 * 폼 상태 + refs + 유효성 검사를 한 곳에서 관리하는 훅.
 * initialForm — 수정 모드 프리필용. 게시물 상세 조회가 비동기라 처음엔 undefined로 들어왔다가
 * 로드 완료 시점에 값이 채워지므로, 값이 처음 채워지는 그 순간에만 1회 폼에 반영한다
 * (이후 매 렌더 새로 만들어지는 initialForm 참조가 사용자의 입력을 덮어쓰지 않도록).
 */
export function usePostForm(initialForm?: PostFormData) {
  const [form, setForm] = useState<PostFormData>(
    initialForm ?? INITIAL_FORM,
  );
  const initializedRef = useRef(!!initialForm);

  useEffect(() => {
    if (initialForm && !initializedRef.current) {
      setForm(initialForm);
      initializedRef.current = true;
    }
  }, [initialForm]);

  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLDivElement | null>>>(
    {},
  );
  const setFieldRef = (key: FieldKey) => (el: HTMLDivElement | null) => {
    fieldRefs.current[key] = el;
  };

  const setPhotos = (photos: PhotoItem[]) =>
    setForm((prev) => ({ ...prev, photos }));
  const setCategory = (category: PostCategory | null) =>
    setForm((prev) => ({ ...prev, category }));
  const setCatchMethod = (catchMethod: string) =>
    setForm((prev) => ({ ...prev, catchMethod }));
  const setBait = (baitCategory: BaitCategoryKey, baitDetail: string) =>
    setForm((prev) => ({
      ...prev,
      baitCategory,
      baitDetail,
      // 루어가 아닌 미끼로 바꾸면 루어색 선택은 의미가 없으므로 초기화
      lureColor: baitCategory === '옵션 A' ? prev.lureColor : null,
    }));
  const setLureColor = (lureColor: string) =>
    setForm((prev) => ({ ...prev, lureColor }));
  const setSizeInCm = (sizeInCm: string) =>
    setForm((prev) => ({ ...prev, sizeInCm }));
  const setCountInCategory = (countInCategory: string) =>
    setForm((prev) => ({ ...prev, countInCategory }));
  const setNote = (note: string) => setForm((prev) => ({ ...prev, note }));

  // 루어를 미끼로 선택하면 루어색 선택이 화면에 노출되고, 노출되는 순간부터 필수가 된다.
  const isLureColorRequired = form.baitCategory === '옵션 A';

  const isValid = useMemo(() => {
    return (
      form.photos.length >= 1 &&
      form.category !== null &&
      form.catchMethod !== null &&
      form.baitCategory !== null &&
      form.baitDetail !== null &&
      (!isLureColorRequired || form.lureColor !== null) &&
      isValidSize(form.sizeInCm.trim()) &&
      isValidCount(form.countInCategory.trim()) &&
      form.note.trim().length >= MIN_NOTE_LENGTH
    );
  }, [form, isLureColorRequired]);

  /** 첫 미충족 필드 key 반환. 전부 충족이면 null. */
  const firstInvalidField = (): FieldKey | null => {
    if (form.photos.length < 1) return 'photos';
    if (form.category === null) return 'category';
    if (
      form.catchMethod === null ||
      form.baitCategory === null ||
      form.baitDetail === null
    )
      return 'catchMethod';
    if (isLureColorRequired && form.lureColor === null) return 'lureColor';
    if (!isValidSize(form.sizeInCm.trim())) return 'sizeInCm';
    if (!isValidCount(form.countInCategory.trim())) return 'countInCategory';
    if (form.note.trim().length < MIN_NOTE_LENGTH) return 'note';
    return null;
  };

  /**
   * 미충족 필드로 스크롤 이동 + 포커스.
   * TechniqueBaitField·SizeCountField는 섹션 하나에 두 값을 담으므로 대표 ref key로 통합 참조.
   */
  const focusInvalidField = () => {
    const key = firstInvalidField();
    if (!key) return;
    const refKey: FieldKey =
      key === 'bait' ? 'catchMethod' : key === 'countInCategory' ? 'sizeInCm' : key;
    const el = fieldRefs.current[refKey];
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return {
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
  };
}

export { FIELD_ORDER };
