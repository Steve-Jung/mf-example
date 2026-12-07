// MaintenanceScreen은 layout.tsx의 전용 오버레이(elemsRef['maintenance'])에서
// 렌더되므로 여기서는 null 반환. URL 매칭 및 isMaintenance 판정은 유지됨.
export default function MaintenancePage() {
  return null;
}
