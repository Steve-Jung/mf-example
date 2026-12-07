// 지도 영역을 채워야 하므로 부모가 position:relative 여야 한다
export function NaverMapKeyNotice() {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-100 px-4 text-center">
      <p className="text-sm text-gray-500">
        지도를 보려면 MODERN_PUBLIC_NAVER_CLIENT_ID 를 설정하세요
      </p>
    </div>
  );
}
