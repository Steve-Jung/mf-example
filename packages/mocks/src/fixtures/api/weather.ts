import { SPOTS } from './search';
import { kstParts } from './shared';
import { pad2 } from './shared';
import { seeded } from './shared';
import { nearestPort as nearestSharedPort } from '../shared/places';
import { CATEGORY } from '../shared/species';
import { categoryImage } from '../shared/species';

const DAY_MS = 24 * 60 * 60 * 1000;
const FORECAST_DAYS = 7;
const WX_CYCLE = ['맑음', '구름조금', '구름많음', '흐림', '비', '흐린 후 갬', '맑음'];
const WIND_DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const WAVE_DIRS = ['북', '북동', '동', '남', '남서', '서'];

// 7조건식 이름(tide1)과 8조건식 표기(tide2)를 15일 주기로 순환한다
const TIDE1 = ['한매', '두매', '세매', '네매', '다섯매', '여섯매', '일곱매', '여덟매', '아홉매', '열매', '한꺽기', '두꺽기', '무시', '한매', '두매'];
const TIDE2 = ['1물', '2물', '3물', '4물', '5물', '6물', '7물', '8물', '9물', '10물', '11물', '12물', '13물', '14물', '조금'];

function fmt(n: number, digits = 1): string {
  return n.toFixed(digits);
}

/** 요청 시각 기준 KST 오늘 00시부터 3시간 간격 7일치를 만들어야 화면의 롤링 윈도우가 채워진다 */
export function weatherForecast(lat: number, lon: number) {
  const now = new Date();
  const seedBase = Math.round(lat * 100) + Math.round(lon * 100);
  const weather: Record<string, string>[] = [];
  const tide: Record<string, string>[] = [];
  const isWarmSeason = (() => {
    const m = kstParts(now).m;
    return m >= 5 && m <= 10;
  })();
  const baseTemp = isWarmSeason ? 22 : 6;
  const baseSea = isWarmSeason ? 20 : 11;

  for (let day = 0; day < FORECAST_DAYS; day += 1) {
    const p = kstParts(new Date(now.getTime() + day * DAY_MS));
    const dateKey = `${p.y}${pad2(p.m)}${pad2(p.d)}`;
    const wx = WX_CYCLE[(day + (seedBase % 3)) % WX_CYCLE.length];

    for (let h = 0; h < 24; h += 3) {
      const s = seeded(seedBase + day * 31 + h);
      const diurnal = Math.sin(((h - 6) / 24) * Math.PI * 2) * 4;
      const temp = baseTemp + diurnal + (s - 0.5) * 2;
      const ws = 2 + s * 6;
      weather.push({
        time: `${dateKey}${pad2(h)}`,
        wd: WIND_DIRS[(day + h / 3) % WIND_DIRS.length],
        ws: fmt(ws),
        wx,
        hum: String(Math.round(55 + s * 30)),
        temp: fmt(temp),
        stemp: fmt(temp - ws * 0.4),
        prep: wx === '비' ? fmt(1 + s * 4) : '0',
        press: String(Math.round(1010 + (s - 0.5) * 12)),
        sea_temp: fmt(baseSea + (s - 0.5)),
        waveht: fmt(0.4 + s * 1.4),
        sunrise: isWarmSeason ? '05:41' : '07:18',
        sunset: isWarmSeason ? '19:22' : '17:16',
        waveprd: fmt(4 + s * 4),
        wavedir: WAVE_DIRS[(day + h) % WAVE_DIRS.length],
        tideHt: String(Math.round(300 + Math.sin(((h + day * 0.8) / 12.4) * Math.PI * 2) * 250)),
      });
    }

    const shift = (day * 50) % (12 * 60);
    const times = [shift, shift + 372, shift + 745, shift + 1117].filter((m) => m < 24 * 60);
    const phase = (p.d + seedBase) % TIDE1.length;
    const range = Math.round(380 + Math.sin((phase / 15) * Math.PI) * 300);
    times.forEach((min, i) => {
      const high = i % 2 === 0;
      tide.push({
        date: dateKey,
        time: `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`,
        level: String(high ? 300 + Math.round(range / 2) : 300 - Math.round(range / 2)),
        type: high ? '만조' : '간조',
        tide1: TIDE1[phase],
        tide2: TIDE2[phase],
        tidalrange: high ? `+${range}` : `-${range}`,
      });
    });
  }

  return { lat: String(lat), lon: String(lon), weather, tide };
}

export function seasonCategory() {
  const month = String(kstParts(new Date()).m);
  const sea = CATEGORY.filter((f) => f.locationType === 'sea' && f.inSeason);
  const fresh = CATEGORY.filter((f) => f.locationType === 'fresh-water');
  const picked = [...sea.slice(0, 7), ...fresh.slice(0, 3)];
  return picked.map((f, i) => ({
    categoryId: f.id,
    categoryTitle: f.title,
    address: '추가 정보',
    month,
    rank: i + 1,
    postCount: 120 - i * 9,
    smallImageUrl: categoryImage(f.id, 100, 100),
    mediumImageUrl: categoryImage(f.id, 300, 300),
    largeImageUrl: categoryImage(f.id, 600, 600),
    locationType: f.locationType === 'sea' ? '바다' : '민물',
  }));
}

/** 출발·도착 사이 완만한 곡선 경로 — 실제 도로망 대신 쓴다 */
export function directions(startLat: number, startLon: number, goalLat: number, goalLon: number) {
  const steps = 40;
  const dLat = goalLat - startLat;
  const dLon = goalLon - startLon;
  const bend = 0.15;
  const path: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const arc = Math.sin(t * Math.PI) * bend;
    path.push([
      Number((startLon + dLon * t - dLat * arc).toFixed(6)),
      Number((startLat + dLat * t + dLon * arc).toFixed(6)),
    ]);
  }
  const straightKm =
    Math.sqrt((dLat * 111) ** 2 + (dLon * 111 * Math.cos((startLat * Math.PI) / 180)) ** 2) || 0.5;
  const distance = Math.round(straightKm * 1.3 * 1000);
  const duration = Math.round((distance / 1000 / 55) * 60 * 60 * 1000);
  return {
    path,
    summary: {
      distance,
      duration,
      tollFare: distance > 50000 ? Math.round(distance / 1000) * 50 : 0,
      fuelPrice: Math.round((distance / 1000 / 12) * 1650),
      taxiFare: 4800 + Math.round(distance / 130) * 100,
      departureTime: new Date().toISOString().slice(0, 19),
    },
  };
}

/** 좌표에서 가까운 공용 장소를 기준으로 주소·해역·스팟을 돌려준다 */
export function reverseGeoCode(lat: number, lon: number) {
  const port = nearestSharedPort({ lat, lng: lon });
  const dist = Math.hypot(port.lat - lat, port.lng - lon);
  const spot = SPOTS.find((s) => Math.hypot(s.latitude - lat, s.longitude - lon) < 0.006);
  const atSea = dist < 0.05 && seeded(Math.round(lat * 1000 + lon * 1000)) > 0.5;
  return {
    addr: '추가 정보',
    addrLand: '추가 정보',
    addrSmall: '추가 정보',
    ...(atSea
      ? { seaBoundary: { seaName: '추가 정보', seaNameDetail: '추가 정보' } }
      : {}),
    ...(spot ? { spotBoundary: { id: spot.id, spotName: spot.spotName, spotNameDetail: null } } : {}),
  };
}
