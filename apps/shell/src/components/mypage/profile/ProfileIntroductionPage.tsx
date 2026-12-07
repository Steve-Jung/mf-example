import { useEffect, useState } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { showToast } from '@mf-project/ui';
import { ProfileFieldLayout } from './ProfileFieldLayout';
import { ProfileTextField } from './ProfileTextField';
import { useAuthProfile, useUpdateUser } from './useProfile';

const MAX_LENGTH = 20;

export default function ProfileIntroductionPage() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();
  const updateUser = useUpdateUser();
  const [value, setValue] = useState('');

  // 응답이 늦게 도착하면 그때 초기값을 채워야 한다
  useEffect(() => {
    if (profile) setValue(profile.biography ?? '');
  }, [profile]);

  const saveDisabled =
    !profile || value === (profile.biography ?? '') || updateUser.isPending;

  const handleSave = () => {
    if (saveDisabled) return;
    updateUser.mutate(
      { biography: value },
      {
        onSuccess: () => {
          showToast({ message: '저장되었습니다.' });
          navigate(-1);
        },
        onError: () => showToast({ message: '저장에 실패했습니다.' }),
      },
    );
  };

  return (
    <ProfileFieldLayout
      highlight="한 줄 소개"
      titleRest="를 입력해 주세요"
      description="다른 회원들께 소개한 내 한 줄 소개를 입력해 주세요."
      saveDisabled={saveDisabled}
      onSave={handleSave}
    >
      <ProfileTextField
        label="한 줄 소개"
        counter={{ current: value.length, max: MAX_LENGTH }}
        value={value}
        onChange={setValue}
        placeholder="예) 경기/인천 배스 앵글러"
        maxLength={MAX_LENGTH}
      />
    </ProfileFieldLayout>
  );
}
