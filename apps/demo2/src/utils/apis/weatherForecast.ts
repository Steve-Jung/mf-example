import AFAxios from '../axios';

export interface RawTide {
  date: string; // YYYYMMDD
  time: string; // HH:mm (추정 — 실응답 포맷 확인 필요)
  level: string; // 조위 높이 cm
  type: string; // 만조/간조
  tide1: string; // 조건식 (서해 기준)
  tide2: string; // 조건식 (남해/동해 기준)
  tidalrange: string; // 조차 cm (부호 있음)
}

export interface RawWeather {
  time: string; // YYYYMMDDHH
  wd: string; // 풍향
  ws: string; // 풍속 m/s
  wx: string; // 날씨상태
  hum: string; // 습도 %
  temp: string; // 기온 °C
  stemp: string; // 체감기온 °C
  prep: string; // 강수량 mm
  press: string; // 기압 hPa
  sea_temp: string; // 수온 °C
  waveht: string; // 파고 m
  sunrise: string; // 일출
  sunset: string; // 일몰
  waveprd: string; // 파주기 초
  wavedir: string; // 파향
  tideHt: string; // 조위(예보) cm
}

interface WeatherForecastByLocationResponse {
  lat: string;
  lon: string;
  weather: RawWeather[];
  tide: RawTide[];
}

export const getWeatherForecastByLocation = async (
  lat: number,
  lon: number,
) => {
  const { data } = await AFAxios.get<WeatherForecastByLocationResponse>(
    `/api/weather-forecast-by-location?lat=${lat}&lon=${lon}`,
  );

  return {
    tide: data.tide ?? [],
    weather: data.weather ?? [],
  };
};

/**
 * 주어진 좌표의 날씨를 현재 시각 기준으로 서버에 저장한다("샷") — 게시물 등록 직전에 호출하면
 * 백엔드가 이 저장 시점과 이어서 생성되는 게시물을 매칭한다(응답에 별도 상관관계 id는 없고
 * 시각/좌표/유저 기준 매칭으로 추정). 그래서 반드시 createPost *이전*에 완료돼야 하며,
 * 게시물 조회에 영향 없는 부가 기능이라 실패해도 등록 자체를 막지 않는다(호출부에서 흡수).
 */
export const shootWeather = async (lat: number, lon: number) => {
  await AFAxios.post('/api/shootWeather', { lat, lon });
};
