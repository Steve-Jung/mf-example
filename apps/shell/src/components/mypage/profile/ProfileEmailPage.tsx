import { useEffect, useState } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { showToast } from '@mf-project/ui';
import { ProfileFieldLayout } from './ProfileFieldLayout';
import { ProfileTextField } from './ProfileTextField';
import { EMAIL_DUPLICATED_CODE } from './useProfile';
import { useAuthProfile } from './useProfile';
import { useCheckEmail } from './useProfile';
import { useUpdateUser } from './useProfile';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProfileEmailPage() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();
  const checkEmail = useCheckEmail();
  const updateUser = useUpdateUser();
  const [value, setValue] = useState('');
  const [duplicated, setDuplicated] = useState(false);
  const [touched, setTouched] = useState(false);

  // 응답이 늦게 도착하면 그때 초기값을 채워야 한다
  useEffect(() => {
    if (profile) setValue(profile.email);
  }, [profile]);

  const trimmed = value.trim();
  const formatValid = EMAIL_PATTERN.test(trimmed);
  const changed = !!profile && trimmed !== profile.email;

  const handleChange = (next: string) => {
    setValue(next);
    setTouched(true);
    setDuplicated(false);
  };

  const saveDisabled =
    !profile ||
    !formatValid ||
    !changed ||
    duplicated ||
    checkEmail.isPending ||
    updateUser.isPending;

  const handleSave = () => {
    if (saveDisabled) return;
    // 중복 이메일로는 저장할 수 없으므로 저장 직전에 확인해야 한다
    checkEmail.mutate(trimmed, {
      onSuccess: (res) => {
        if (res.code === EMAIL_DUPLICATED_CODE) {
          setDuplicated(true);
          return;
        }
        updateUser.mutate(
          { email: trimmed },
          {
            onSuccess: () => {
              showToast({ message: '저장되었습니다.' });
              navigate(-1);
            },
            onError: () => showToast({ message: '저장에 실패했습니다.' }),
          },
        );
      },
      onError: () => showToast({ message: '이메일 확인에 실패했습니다.' }),
    });
  };

  let error: string | undefined;
  if (duplicated) {
    error = '이미 사용 중인 이메일입니다.';
  } else if (touched && trimmed.length > 0 && !formatValid) {
    error = '이메일 형식이 올바르지 않습니다.';
  }

  return (
    <ProfileFieldLayout
      highlight="이메일"
      titleRest="을 입력해 주세요"
      description="안내를 받으실 이메일을 입력해 주세요."
      saveDisabled={saveDisabled}
      onSave={handleSave}
    >
      <ProfileTextField
        label="이메일"
        type="email"
        value={value}
        onChange={handleChange}
        error={error}
      />
    </ProfileFieldLayout>
  );
}
