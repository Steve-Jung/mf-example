// 일반 404 화면은 layout.tsx의 elemsRef['notFound'] 오버레이가 렌더한다
// (헤더/네비 없는 풀스크린 + GSAP 부드러운 등장). 여기선 라우트 매칭만 담당.
export default function CatchAll() {
  return null;
}
