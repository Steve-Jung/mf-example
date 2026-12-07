import { useEffect, useState } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { showToast } from '@mf-project/ui';
import { ProfileFieldLayout } from './ProfileFieldLayout';
import { ProfileTextField } from './ProfileTextField';
import { NICKNAME_DUPLICATED_CODE } from './useProfile';
import { NICKNAME_INVALID_CODE } from './useProfile';
import { useAuthProfile } from './useProfile';
import { useCheckNickName } from './useProfile';
import { useUpdateUser } from './useProfile';

export default function ProfileNicknamePage() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();
  const checkNickName = useCheckNickName();
  const updateUser = useUpdateUser();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();

  // 응답이 늦게 도착하면 그때 초기값을 채워야 한다
  useEffect(() => {
    if (profile) setValue(profile.nickName);
  }, [profile]);

  const trimmed = value.trim();

  const handleChange = (next: string) => {
    setValue(next);
    setError(undefined);
  };

  const saveDisabled =
    !profile ||
    trimmed.length === 0 ||
    trimmed === profile.nickName ||
    !!error ||
    checkNickName.isPending ||
    updateUser.isPending;

  const handleSave = () => {
    if (saveDisabled) return;
    // 중복 닉네임으로는 저장할 수 없으므로 저장 직전에 확인해야 한다
    checkNickName.mutate(trimmed, {
      onSuccess: (res) => {
        if (res.code === NICKNAME_DUPLICATED_CODE) {
          setError('이미 사용 중인 닉네임입니다.');
          return;
        }
        if (res.code === NICKNAME_INVALID_CODE) {
          setError('사용할 수 없는 닉네임입니다.');
          return;
        }
        updateUser.mutate(
          { nickName: trimmed },
          {
            onSuccess: () => {
              showToast({ message: '저장되었습니다.' });
              navigate(-1);
            },
            onError: () => showToast({ message: '저장에 실패했습니다.' }),
          },
        );
      },
      onError: () => showToast({ message: '닉네임 확인에 실패했습니다.' }),
    });
  };

  return (
    <ProfileFieldLayout
      highlight="이름(닉네임)"
      titleRest="을 입력해 주세요"
      description="실명이 아닌 닉네임으로 입력해 주세요."
      saveDisabled={saveDisabled}
      onSave={handleSave}
    >
      <ProfileTextField
        label="이름(닉네임)"
        value={value}
        onChange={handleChange}
        error={error}
      />
    </ProfileFieldLayout>
  );
}
