import { useEffect, useRef, useState } from 'react';
import { IcUser } from '@mf-project/ui';
import { showToast } from '@mf-project/ui';
import { IcPen } from '../icons/IcPen';
import { useUpdateUser, useUploadProfileImage } from './useProfile';

interface ProfileAvatarFieldProps {
  profileImage: string;
}

export function ProfileAvatarField({ profileImage }: ProfileAvatarFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const uploadImage = useUploadProfileImage();
  const updateUser = useUpdateUser();
  const pending = uploadImage.isPending || updateUser.isPending;

  // objectURL은 직접 해제해야 누수되지 않는다
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 같은 파일을 다시 선택해도 onChange가 발화하려면 값을 비워야 한다
    e.target.value = '';
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    try {
      const uploaded = await uploadImage.mutateAsync(file);
      await updateUser.mutateAsync({ profileImage: uploaded.url });
      showToast({ message: '프로필 사진이 변경되었습니다.' });
    } catch {
      setPreview(null);
      showToast({ message: '프로필 사진 변경에 실패했습니다.' });
    }
  };

  const src = preview ?? profileImage;

  return (
    <div className="flex justify-center">
      <div className="relative w-[92px] h-[92px]">
        <div className="w-full h-full rounded-full overflow-hidden bg-[#E7E7EC] flex items-center justify-center">
          {src ? (
            <img
              src={src}
              alt="프로필 사진"
              className="w-full h-full object-cover"
            />
          ) : (
            <IcUser width={50} height={50} fill="#8589A0" />
          )}
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={pending}
          aria-label="프로필 사진 변경"
          className="absolute right-0 bottom-0 w-[28px] h-[28px] rounded-full bg-[#32008C] ring-[3px] ring-[#F1F2F7] flex items-center justify-center disabled:opacity-40"
        >
          <IcPen width={16} height={16} fill="#E7E7EC" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleChange}
          className="sr-only"
        />
      </div>
    </div>
  );
}
