import { useEffect } from 'react';
import { useRef } from 'react';
import { useState } from 'react';
import { useNavigate } from '@modern-js/runtime/router';
import { showToast } from '@mf-project/ui';
import gsap from 'gsap';
import { MyPageSubPageHeader } from '../../MyPageSubPageHeader';
import { useAuthProfile } from '../useProfile';
import { useUpdateUser } from '../useProfile';
import { CodeInputScene } from './PhoneChangeScenes';
import { PhoneInputScene } from './PhoneChangeScenes';
import { StatusScene } from './PhoneChangeScenes';
import { CERT_CODE_MISMATCH } from './usePhoneVerification';
import { useSendCertificationCode } from './usePhoneVerification';
import { useVerifyCertificationCode } from './usePhoneVerification';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { validatePhone } from '@/lib/validators';

type PhoneChangeScene =
  'current' | 'currentCode' | 'new' | 'newCode' | 'processing' | 'done';

/** 로그인 콘텐츠 첫 등장과 같은 오프셋 — 씬이 아래에서 올라오고 위로 빠진다 */
const SCENE_SHIFT_PX = 14;
const SCENE_OUT_SEC = 0.3;
const SCENE_IN_SEC = 0.55;

/** 완료 문구를 읽을 시간 — 이보다 짧으면 페이드가 문구를 덮는다 */
const DONE_HOLD_MS = 900;

const digitsOf = (value: string) => value.replace(/[^0-9]/g, '');

export default function PhoneChangePage() {
  const navigate = useNavigate();
  const { data: profile } = useAuthProfile();

  const sendCode = useSendCertificationCode();
  const verifyCode = useVerifyCertificationCode();
  const updateUser = useUpdateUser();

  const [scene, setScene] = useState<PhoneChangeScene>('current');
  const [displayedScene, setDisplayedScene] =
    useState<PhoneChangeScene>('current');

  const [currentPhone, setCurrentPhone] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [code, setCode] = useState('');
  const [currentMessageId, setCurrentMessageId] = useState('');
  const [newMessageId, setNewMessageId] = useState('');
  const [timerStart, setTimerStart] = useState(0);
  const [error, setError] = useState('');

  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevSceneRef = useRef<PhoneChangeScene>(scene);
  const prevDisplayedRef = useRef<PhoneChangeScene>(displayedScene);
  const doneTimerRef = useRef(0);

  const busy = sendCode.isPending || verifyCode.isPending;
  const isProcessing = scene === 'processing' || scene === 'done';

  // 입력 직후 바로 누를 수 있도록 하단 버튼이 키보드 위에 있어야 한다.
  // 루트는 border-box라 padding을 넣어도 rect는 그대로 — 측정과 적용이 서로를 흔들지 않는다.
  const keyboardInset = useKeyboardInset(rootRef);

  // 나가는 씬은 위로 빠진다
  useEffect(() => {
    if (scene === prevSceneRef.current) return;
    prevSceneRef.current = scene;

    const el = contentRef.current;
    if (!el) {
      setDisplayedScene(scene);
      return;
    }
    gsap.killTweensOf(el);
    gsap.to(el, {
      y: -SCENE_SHIFT_PX,
      opacity: 0,
      duration: SCENE_OUT_SEC,
      ease: 'power2.in',
      onComplete: () => setDisplayedScene(scene),
    });
  }, [scene]);

  // 들어오는 씬은 아래에서 올라온다 — 전환이 끝난 뒤에 포커스를 줘야 키보드가 레이아웃을 흔들지 않는다
  useEffect(() => {
    if (displayedScene === prevDisplayedRef.current) return;
    prevDisplayedRef.current = displayedScene;

    const el = contentRef.current;
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { y: SCENE_SHIFT_PX, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: SCENE_IN_SEC,
        ease: 'power3.out',
        onComplete: () => inputRef.current?.focus(),
      },
    );
  }, [displayedScene]);

  useEffect(() => {
    const content = contentRef.current;
    return () => {
      window.clearTimeout(doneTimerRef.current);
      if (content) gsap.killTweensOf(content);
    };
  }, []);

  const sendTo = async (phone: string, onSent: (messageId: string) => void) => {
    try {
      const res = await sendCode.mutateAsync(phone);
      onSent(res.messageId ?? '');
      setCode('');
      setError('');
      setTimerStart(Date.now());
    } catch {
      setError('인증번호 발송에 실패했어요. 잠시 후 다시 시도해주세요.');
    }
  };

  const handleCurrentSubmit = async () => {
    const digits = digitsOf(currentPhone);
    if (!validatePhone(digits)) {
      setError('휴대폰 번호를 확인해주세요.');
      return;
    }
    const registered = digitsOf(profile?.mobilePhone ?? '');
    if (registered && registered !== digits) {
      setError('현재 등록된 번호와 일치하지 않아요.');
      return;
    }
    await sendTo(digits, (messageId) => {
      setCurrentMessageId(messageId);
      setScene('currentCode');
    });
  };

  const handleCurrentCodeSubmit = async () => {
    try {
      const res = await verifyCode.mutateAsync({
        mobilePhone: digitsOf(currentPhone),
        messageId: currentMessageId,
        codeFromClient: code,
      });
      if (res.code === CERT_CODE_MISMATCH || !res.verificationCheckCode) {
        setError('인증 번호를 확인해주세요.');
        return;
      }
      // 기존 번호 인증은 본인확인 게이트라 코드를 서버로 다시 보내지 않는다
      setCode('');
      setError('');
      setScene('new');
    } catch {
      setError('인증에 실패했어요. 다시 시도해주세요.');
    }
  };

  const handleNewSubmit = async () => {
    const digits = digitsOf(newPhone);
    if (!validatePhone(digits)) {
      setError('휴대폰 번호를 확인해주세요.');
      return;
    }
    if (digits === digitsOf(currentPhone)) {
      setError('현재 번호와 다른 번호를 입력해주세요.');
      return;
    }
    await sendTo(digits, (messageId) => {
      setNewMessageId(messageId);
      setScene('newCode');
    });
  };

  const handleNewCodeSubmit = async () => {
    const digits = digitsOf(newPhone);
    let verificationCheckCode = '';
    try {
      const res = await verifyCode.mutateAsync({
        mobilePhone: digits,
        messageId: newMessageId,
        codeFromClient: code,
      });
      if (res.code === CERT_CODE_MISMATCH || !res.verificationCheckCode) {
        setError('인증 번호를 확인해주세요.');
        return;
      }
      verificationCheckCode = res.verificationCheckCode;
    } catch {
      setError('인증에 실패했어요. 다시 시도해주세요.');
      return;
    }

    setError('');
    setScene('processing');
    try {
      await updateUser.mutateAsync({
        mobilePhone: digits,
        verificationCheckCode,
      });
      setScene('done');
      doneTimerRef.current = window.setTimeout(() => {
        // 변경을 끝내고 나가는 퇴장만 페이드다 — 뒤로가기는 슬라이드로 물러난다
        navigate('/mypage/profile', {
          replace: true,
          state: { fadeExit: true },
        });
      }, DONE_HOLD_MS);
    } catch {
      showToast({ message: '휴대폰 번호 변경에 실패했어요.' });
      setError('변경에 실패했어요. 다시 시도해주세요.');
      setScene('newCode');
    }
  };

  const handleResend = () => {
    if (busy) return;
    if (displayedScene === 'currentCode') {
      void sendTo(digitsOf(currentPhone), setCurrentMessageId);
      return;
    }
    void sendTo(digitsOf(newPhone), setNewMessageId);
  };

  const renderScene = () => {
    switch (displayedScene) {
      case 'current':
        return (
          <PhoneInputScene
            title={
              <>
                현재 사용 중인
                <br />
                휴대폰 번호를 입력해 주세요.
              </>
            }
            value={currentPhone}
            onChange={(value) => {
              setCurrentPhone(digitsOf(value));
              setError('');
            }}
            error={error}
            inputRef={inputRef}
            submitLabel="인증번호 받기"
            submitDisabled={busy || !currentPhone}
            keyboardOpen={keyboardInset > 0}
            onSubmit={handleCurrentSubmit}
          />
        );
      case 'currentCode':
        return (
          <CodeInputScene
            mobilePhone={digitsOf(currentPhone)}
            value={code}
            onChange={(value) => {
              setCode(digitsOf(value));
              setError('');
            }}
            error={error}
            inputRef={inputRef}
            timerStart={timerStart}
            onResend={handleResend}
            submitDisabled={busy || code.length < 4}
            keyboardOpen={keyboardInset > 0}
            onSubmit={handleCurrentCodeSubmit}
          />
        );
      case 'new':
        return (
          <PhoneInputScene
            title={
              <>
                새로 사용하실
                <br />
                휴대폰 번호를 입력해 주세요.
              </>
            }
            value={newPhone}
            onChange={(value) => {
              setNewPhone(digitsOf(value));
              setError('');
            }}
            error={error}
            inputRef={inputRef}
            submitLabel="인증번호 받기"
            submitDisabled={busy || !newPhone}
            keyboardOpen={keyboardInset > 0}
            onSubmit={handleNewSubmit}
          />
        );
      case 'newCode':
        return (
          <CodeInputScene
            mobilePhone={digitsOf(newPhone)}
            value={code}
            onChange={(value) => {
              setCode(digitsOf(value));
              setError('');
            }}
            error={error}
            inputRef={inputRef}
            timerStart={timerStart}
            onResend={handleResend}
            submitDisabled={busy || updateUser.isPending || code.length < 4}
            keyboardOpen={keyboardInset > 0}
            onSubmit={handleNewCodeSubmit}
          />
        );
      case 'processing':
        return <StatusScene message="연락처 변경 중..." showSpinner />;
      default:
        return (
          <StatusScene
            message="변경처리가 완료되었습니다"
            showSpinner={false}
          />
        );
    }
  };

  return (
    <div
      ref={rootRef}
      className="h-full flex flex-col bg-white"
      style={{ paddingBottom: keyboardInset }}
    >
      <MyPageSubPageHeader
        title="휴대폰 번호 변경"
        backDisabled={isProcessing}
        bgClass="bg-white"
      />
      <div ref={contentRef} className="flex-1 flex flex-col min-h-0">
        {renderScene()}
      </div>
    </div>
  );
}
