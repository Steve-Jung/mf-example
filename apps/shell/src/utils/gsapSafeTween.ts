import gsap from 'gsap';

/**
 * 백그라운드에서 오래 멈춰 있던 탭이 복귀할 때 GSAP ticker(rAF 기반)가 재개되지 않으면
 * onComplete가 영영 안 불려 트윈 대상 값이 시작 상태에 고정된다. setTimeout은 탭이 완전히
 * 얼어붙어 있어도 브라우저가 다시 포그라운드로 돌리는 순간 밀린 타이머까지 포함해 반드시
 * 발화하므로, ticker 재개 여부와 무관하게 최종 상태 도달을 보장한다.
 *
 * natural onComplete와 fallback 중 먼저 온 쪽이 커밋하고 나머지는 무시한다(idempotent).
 * 반환값은 정리용 cleanup — effect cleanup 또는 다음 트윈 시작 시 반드시 호출해야
 * unmount 후, 혹은 새 트윈이 이미 시작된 뒤 stale fallback이 실행되는 걸 막는다.
 */
function runWithFallback(
  start: (onNaturalComplete: () => void) => void,
  commitFinal: () => void,
  totalMs: number,
): () => void {
  let settled = false;

  const commit = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(fallbackId);
    commitFinal();
  };

  start(commit);
  const fallbackId = window.setTimeout(commit, totalMs + 300);

  return () => {
    settled = true;
    window.clearTimeout(fallbackId);
  };
}

/** gsap.to에 fallback 안전망을 씌운다. */
export function tweenWithFallback(
  target: gsap.TweenTarget,
  vars: gsap.TweenVars,
): () => void {
  const totalMs =
    ((Number(vars.duration) || 0) + (Number(vars.delay) || 0)) * 1000;
  const { onComplete, ...finalVars } = vars;

  return runWithFallback(
    (onSettle) => gsap.to(target, { ...vars, onComplete: onSettle }),
    () => {
      gsap.killTweensOf(target);
      gsap.set(target, finalVars);
      onComplete?.();
    },
    totalMs,
  );
}

/**
 * gsap.from(children stagger 등)에 동일한 안전망을 씌운다. tweenWithFallback과 달리
 * "최종 상태"가 vars 자체가 아니라 대상의 원래(시작 전) 상태이므로, 안전망 발동 시
 * clearProps로 GSAP가 심어둔 인라인 스타일을 걷어내 원래 상태로 되돌린다.
 *
 * clearProps는 반드시 'transform,opacity'(이 함수가 실제로 다루는 값)로 좁혀야 한다.
 * 'all'을 쓰면 대상 엘리먼트에 React 등이 이미 심어둔 다른 인라인 스타일(gap,
 * backgroundColor 등)까지 통째로 지워진다 — stagger 대상이 자체 inline style을 가진
 * 컴포넌트(예: gap을 인라인으로 주는 섹션, backgroundColor를 인라인으로 받는 Footer)일 때
 * 실제로 그 스타일이 날아가는 사고가 있었다.
 */
export function fromWithFallback(
  targets: gsap.TweenTarget,
  vars: gsap.TweenVars,
): () => void {
  const totalMs =
    ((Number(vars.duration) || 0) + (Number(vars.delay) || 0)) * 1000;

  return runWithFallback(
    (onSettle) => gsap.from(targets, { ...vars, onComplete: onSettle }),
    () => {
      gsap.killTweensOf(targets);
      gsap.set(targets, { clearProps: 'transform,opacity' });
    },
    totalMs,
  );
}
