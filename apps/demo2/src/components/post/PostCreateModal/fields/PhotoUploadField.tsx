import { useEffect, useRef, useState } from 'react';
import { showToast } from '@mf-project/ui';
import { pickImage } from '@mf-project/bridge';
import { useIsApp } from '@mf-project/global-state';
import { base64ToFile } from '@/utils/imageUtils';
import ImageUploadIcon from '../ImageUploadIcon';
import type { PhotoItem } from '../types';

/** 최대 첨부 장수 — 단일 소스. 추후 3/5/10장 등으로 바뀌면 여기 한 곳만 수정하면 된다. */
const MAX_PHOTOS = 10;

/** 여러 장 추가 시 썸네일이 한꺼번에 뙇 뜨지 않고 순서대로 나타나는 시각적 간격(ms) */
const REVEAL_STAGGER_MS = 60;

interface PhotoUploadFieldProps {
  photos: PhotoItem[];
  onChange: (photos: PhotoItem[]) => void;
  fieldRef?: React.Ref<HTMLDivElement>;
  disabled?: boolean;
}

/** photos 배열 렌더용 안정 key — existing은 url, new는 File 참조 기반 */
const keyOf = (item: PhotoItem, idx: number) =>
  item.kind === 'existing'
    ? `existing:${item.url}`
    : `new:${idx}:${item.file.name}:${item.file.size}`;

function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg
      className="animate-spin"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="10" cy="10" r="8" stroke="#E1E8F1" strokeWidth="2.4" />
      <path
        d="M10 2C14.4183 2 18 5.58172 18 10"
        stroke="#32008C"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 사진첨부 — 웹뷰: 앱 pickImage 브릿지(카메라/앨범 액션시트), 웹: file input.
 * 브릿지 타임아웃/에러/미지원 시 file input으로 자동 fallback.
 * 최대 장수 초과 선택 시 토스트로 안내하고 초과분은 잘라낸다.
 * 새로 추가된 사진은 로딩 스피너 → 순차 페이드인으로 표시한다(이미지 decode 완료 = onLoad 기준).
 */
export default function PhotoUploadField({
  photos,
  onChange,
  fieldRef,
  disabled,
}: PhotoUploadFieldProps) {
  const isAppView = useIsApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPicking, setIsPicking] = useState(false);
  // 'existing'(이미 서버에 있는 이미지)은 스피너 없이 즉시 로드된 것으로 취급 — 새로 선택한
  // File만 decode 완료(onLoad) 전까지 스피너를 보여준다.
  const [loadedSet, setLoadedSet] = useState<Set<string>>(new Set());
  const objectUrlMapRef = useRef<Map<File, string>>(new Map());

  // photos에서 빠진 File의 blob URL은 즉시 해제 — 재렌더마다 새 URL을 만들지 않도록 File당 1회만 생성.
  useEffect(() => {
    const map = objectUrlMapRef.current;
    const current = new Set(
      photos
        .filter((p): p is PhotoItem & { kind: 'new' } => p.kind === 'new')
        .map((p) => p.file),
    );
    map.forEach((url, file) => {
      if (!current.has(file)) {
        URL.revokeObjectURL(url);
        map.delete(file);
      }
    });
  }, [photos]);

  useEffect(() => {
    const map = objectUrlMapRef.current;
    return () => map.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const getPreviewUrl = (item: PhotoItem) => {
    if (item.kind === 'existing') return item.url;
    const map = objectUrlMapRef.current;
    if (!map.has(item.file)) map.set(item.file, URL.createObjectURL(item.file));
    return map.get(item.file)!;
  };

  const markLoaded = (key: string) => {
    setLoadedSet((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const appendFiles = (files: File[]) => {
    const remaining = MAX_PHOTOS - photos.length;
    if (files.length > remaining) {
      showToast({
        message: `사진은 최대 ${MAX_PHOTOS}장까지 첨부할 수 있어요. ${remaining}장만 추가했어요.`,
      });
    }
    const newItems: PhotoItem[] = files.map((file) => ({ kind: 'new', file }));
    onChange([...photos, ...newItems].slice(0, MAX_PHOTOS));
  };

  const handleAddClick = async () => {
    if (disabled || photos.length >= MAX_PHOTOS) return;

    if (isAppView) {
      setIsPicking(true);
      try {
        const res = await pickImage({
          multiple: true,
          maxCount: MAX_PHOTOS - photos.length,
        });
        setIsPicking(false);

        if (res.status === 'cancelled') return;

        if (res.status === 'success' && res.images.length > 0) {
          const files = res.images
            .map((img, i) =>
              img.base64
                ? base64ToFile(
                    img.base64,
                    img.fileName || `post-${Date.now()}-${i}.jpg`,
                  )
                : null,
            )
            .filter((f): f is File => f !== null);
          if (files.length > 0) {
            appendFiles(files);
            return;
          }
        }
        // status: 'error' | 'permission_denied' 또는 이미지 없음 → file input fallback
      } catch {
        setIsPicking(false);
      }
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    appendFiles(files);
    e.target.value = '';
  };

  const handleRemove = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  return (
    <section aria-label="사진 첨부" ref={fieldRef}>
      <div className="flex items-center justify-between mb-[10px]">
        <strong className="text-[15px] font-bold text-[#363636]">
          사진첨부
        </strong>
        <span className="text-[13px] font-medium text-[#835CE5]">필수항목</span>
      </div>

      {/*
        반응형 그리드 — 모바일 3~4열, 태블릿/PC(md 768px~) 6열.
        등록된 사진이 앞, 추가 버튼은 항상 맨 뒤(꽉 차면 숨김).

        정사각형 셀은 Tailwind aspect-square 유틸을 쓰지 않고 인라인 style로 강제한다:
        packages/ui/tailwind.config.js가 구버전 @tailwindcss/aspect-ratio 플러그인을 등록해두어
        v3 코어 aspect-* 유틸과 충돌해 실제로는 정사각형이 적용되지 않는 현상이 있었다.
        items-start도 필수 — 없으면 grid 기본 stretch가 셀을 행 높이만큼 늘려버린다.
      */}
      <div className="grid grid-cols-3 min-[380px]:grid-cols-4 md:grid-cols-6 gap-[8px] items-start">
        {photos.map((photo, idx) => {
          const key = keyOf(photo, idx);
          // existing(수정 진입 시 기존 서버 이미지)은 스피너 없이 항상 로드된 것으로 취급
          const isLoaded = photo.kind === 'existing' || loadedSet.has(key);
          return (
            <div
              key={key}
              className="relative w-full rounded-[4px] overflow-hidden bg-[#F3F3F3] transition-all duration-300 ease-out"
              style={{
                aspectRatio: '1 / 1',
                opacity: isLoaded ? 1 : 0,
                transform: isLoaded ? 'scale(1)' : 'scale(0.94)',
                transitionDelay: `${idx * REVEAL_STAGGER_MS}ms`,
              }}
            >
              <img
                src={getPreviewUrl(photo)}
                alt={`첨부 사진 ${idx + 1}`}
                onLoad={() => markLoaded(key)}
                className="w-full h-full object-cover"
              />
              {!isLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#F3F3F3]">
                  <Spinner />
                </div>
              )}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                disabled={disabled}
                aria-label={`사진 ${idx + 1} 삭제`}
                className="absolute top-[4px] right-[4px] w-[18px] h-[18px] rounded-full bg-[#1A1A1A] flex items-center justify-center outline-none focus:outline-none focus-visible:outline-none"
              >
                <svg
                  width="9"
                  height="9"
                  viewBox="0 0 9 9"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1 1L8 8M8 1L1 8"
                    stroke="#fff"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          );
        })}

        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={handleAddClick}
            disabled={disabled || isPicking}
            aria-label={`사진 추가 (현재 ${photos.length}/${MAX_PHOTOS})`}
            className="flex w-full flex-col items-center justify-center gap-y-[4px] bg-[#F3F3F3] rounded-[4px] disabled:opacity-50 outline-none focus:outline-none focus-visible:outline-none"
            style={{ aspectRatio: '1 / 1' }}
          >
            {isPicking ? (
              <Spinner size={24} />
            ) : (
              <>
                <ImageUploadIcon />
                <span className="text-[13px] font-normal text-[#767676]">
                  {photos.length}/{MAX_PHOTOS}
                </span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        aria-label="사진 파일 선택"
        className="sr-only"
        onChange={handleFileChange}
      />
    </section>
  );
}
