import { photo } from './util';

export type CategoryWaterType = 'sea' | 'fresh-water';

export interface MockCategory {
  id: number;
  title: string;
  nameAlias: string;
  nameScientific: string;
  nameEn: string;
  nameJn: string;
  ordoName: string;
  familiaName: string;
  locationType: CategoryWaterType;
  size: string;
  bodyColor: string;
  breedSeason: string;
  location: string;
  lifeStyle: string;
  distribution: string;
  feed: string;
  endangeredSpecies: string;
  categoryCooking: string;
  categoryFeature: string;
  closeSeason: { start: string; end: string; limitedSize: number } | null;
  inSeason: boolean;
}

type Seed = Omit<MockCategory, 'id'>;

// 1–14는 demo1 상품 카테고리와 id·이름이 같아야 한다
const SEEDS: Seed[] = [
  {
    title: '카테고리 A', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '', end: '', limitedSize: 35 }, inSeason: false,
  },
  {
    title: '카테고리 B', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '', end: '', limitedSize: 23 }, inSeason: true,
  },
  {
    title: '카테고리 C', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '', end: '', limitedSize: 24 }, inSeason: true,
  },
  {
    title: '카테고리 D', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '05-11', end: '08-31', limitedSize: 0 }, inSeason: true,
  },
  {
    title: '카테고리 E', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 F', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '05-16', end: '06-30', limitedSize: 0 }, inSeason: true,
  },
  {
    title: '카테고리 G', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '07-01', end: '07-31', limitedSize: 18 }, inSeason: true,
  },
  {
    title: '카테고리 H', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 I', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '', end: '', limitedSize: 30 }, inSeason: false,
  },
  {
    title: '카테고리 J', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 K', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '05-01', end: '05-31', limitedSize: 25 }, inSeason: true,
  },
  {
    title: '카테고리 L', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '01-16', end: '02-15', limitedSize: 35 }, inSeason: true,
  },
  {
    title: '카테고리 M', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'fresh-water', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 N', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: false,
  },
  {
    title: '카테고리 O', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 P', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 Q', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: false,
  },
  {
    title: '카테고리 R', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'sea', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 S', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'fresh-water', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: true,
  },
  {
    title: '카테고리 T', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'fresh-water', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: { start: '04-20', end: '05-31', limitedSize: 18 }, inSeason: false,
  },
  {
    title: '카테고리 U', nameAlias: '', nameScientific: '',
    nameEn: '샘플 설명', nameJn: '샘플 설명', ordoName: '샘플 설명', familiaName: '샘플 설명',
    locationType: 'fresh-water', size: 'S~M', bodyColor: '샘플 설명',
    breedSeason: '샘플 설명', location: '샘플 설명', lifeStyle: '샘플 설명',
    distribution: '샘플 설명', feed: '샘플 설명', endangeredSpecies: '',
    categoryCooking: '샘플 설명', categoryFeature: '샘플 설명',
    closeSeason: null, inSeason: false,
  },
];

export const CATEGORY: MockCategory[] = SEEDS.map((seed, index) => ({
  id: index + 1,
  ...seed,
}));

/** demo1 상품·업체가 쓰는 핵심 카테고리 수 */
export const CORE_SPECIES_COUNT = 14;

export function findCategory(id: number | null | undefined): MockCategory | null {
  return CATEGORY.find((category) => category.id === id) ?? null;
}

export function speciesName(id: number): string {
  return findCategory(id)?.title ?? '';
}

export function categoryImage(id: number, w = 400, h = 300): string {
  return photo({ kind: 'category', label: speciesName(id), seed: `mf-category-${id}`, width: w, height: h });
}
