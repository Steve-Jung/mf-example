/**
 * Remote 서비스(MF) lazy 로딩 중 잠깐 보여주는 최소 스피너.
 * 외부 라이브러리 없이 순수 Tailwind 유틸리티만 사용, 배경은 투명 유지.
 */
export default function SceneLoading() {
  return (
    // opacity-0 delayed-appear: 300ms 내 로드가 끝나면 스피너가 아예 보이지 않고,
    // 그보다 오래 걸리는 경우에만 서서히 나타나 짧은 로딩에서의 깜빡임을 방지한다.
    <div className='absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 delayed-appear'>
      <div className='w-8 h-8 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin' />
    </div>
  );
}
