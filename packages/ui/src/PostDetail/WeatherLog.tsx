import { PostDetailData } from './types';
import { WEATHER_NAME_ICON_DATA } from './weatherNames';
import { WeatherIcon } from '../icons/WeatherIcon';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useMemo } from 'react';
import RecordSectionHeader from './DetailSectionHeader';

type WeatherLogProps = {
  post: PostDetailData;
};

const WeatherLog = ({ post }: WeatherLogProps) => {
  const catchDate = useMemo(() => {
    if (typeof post.catchDate === 'string') {
      return post.catchDate ? new Date(post.catchDate) : new Date();
    }
    return new Date();
  }, [post.catchDate]);

  const getWeatherName = useMemo(() => {
    const currentData = WEATHER_NAME_ICON_DATA.find(
      (element) => element.id === post?.weatherShot?.weather?.wx,
    );
    return currentData?.weather || '맑음';
  }, [post?.weatherShot?.weather?.wx]);


  return (
    // 최상위 mt-[36px] 마진 없음 — 이제 RecordInfo가 부모 아코디언으로 감싸며
    // gap-y-[36px]로 게시물정보 필드와의 섹션 간격을 이미 준다(이중 마진 방지).
    <div>
      <RecordSectionHeader
        title="날씨 로그"
        description="기록 시점의 날씨 정보입니다."
      />
      <div className="flex flex-col gap-y-[10px] px-[23px] mt-[18px]">
        {!!catchDate && (
          <div className="flex items-center">
            <div className="record-content-desc-title">날짜</div>
            <div className="record-content-desc-info">{`${format(
              catchDate,
              'yyyy년 MM월 dd일 eee요일',
              {
                locale: ko,
              },
            )}`}</div>
          </div>
        )}
        {!!catchDate && (
          <div className="flex items-center">
            <div className="record-content-desc-title">시간</div>
            <div className="record-content-desc-info">
              {format(catchDate, 'aaa h시 mm분', {
                locale: ko,
              })}
            </div>
          </div>
        )}
        {!!getWeatherName && (
          <div className="flex items-center">
            <div className="record-content-desc-title">날씨</div>
            <div className="record-content-desc-info">{`${
              post.weatherShot?.weather?.temp || ''
            }˚  ${getWeatherName}`}</div>
            {/* 아이콘이 다른 행(18px)보다 커지면 그 앞뒤 gap이 더 벌어져 보인다 —
             * 텍스트 행 높이에 맞춰 20px로 축소해 행간 리듬을 균일하게 유지한다. */}
            <span className="ml-[8px]">
              <WeatherIcon
                code={post.weatherShot?.weather?.wx ?? ''}
                size={20}
              />
            </span>
          </div>
        )}
        {post.weatherShot?.weather?.prep && (
          <div className="flex items-center">
            <div className="record-content-desc-title">강수</div>
            <div className="record-content-desc-info">
              {`${post.weatherShot?.weather?.prep}mm`}
              {post.weatherShot?.weather?.hum
                ? `  습도 ${post.weatherShot?.weather?.hum}%`
                : ''}
            </div>
          </div>
        )}
        {post.weatherShot?.weather?.ws && (
          <div className="flex items-center">
            <div className="record-content-desc-title">바람</div>
            <div className="record-content-desc-info">
              {`${post.weatherShot?.weather?.ws}m/s`}
              {post.weatherShot?.weather?.wd
                ? `  ${post.weatherShot?.weather?.wd}`
                : ''}
            </div>
          </div>
        )}
        {post.weatherShot?.weather?.sea_temp && (
          <div className="flex items-center">
            <div className="record-content-desc-title">수온</div>
            <div className="record-content-desc-info">{`${post.weatherShot?.weather?.sea_temp}˚`}</div>
          </div>
        )}
        {post.weatherShot?.weather?.press && (
          <div className="flex items-center">
            <div className="record-content-desc-title">기압</div>
            <div className="record-content-desc-info">
              {post.weatherShot?.weather?.press}hpa
            </div>
          </div>
        )}
        {post.weatherShot?.weather?.wave && (
          <div className="flex items-center">
            <div className="record-content-desc-title">파고</div>
            <div className="record-content-desc-info">{`${post.weatherShot?.weather?.wave}m`}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherLog;
