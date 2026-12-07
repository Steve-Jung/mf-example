import { useNavigate } from 'react-router';
import { StatusScreen } from '.';

interface MaintenanceScreenProps {
  maintenanceTime?: string;
  visible?: boolean;
}

export function MaintenanceScreen({
  maintenanceTime = '2025.08.15 02:00 ~ 06:00',
  visible,
}: MaintenanceScreenProps) {
  const navigate = useNavigate();

  return (
    <StatusScreen
      title="서비스 점검 중이에요"
      description={'더 나은 MF Project을 위해\n시스템을 점검하고 있어요.'}
      primaryAction={{
        label: '공지사항 확인하기',
        onClick: () => navigate('/'),
      }}
      secondary={
        <span className="text-[14px] font-medium text-[#767676]">
          점검 시간 {maintenanceTime}
        </span>
      }
    />
  );
}
