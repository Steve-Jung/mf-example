import { addDays } from './common';
import { fileOf } from './common';
import { ymd } from './common';
import { COMPANIES } from './catalog';
import { companyFile } from './catalog';
import { speciesName } from './catalog';
import type { MockCompany } from './catalog';

const TITLES = [
  '소식 샘플 제목 1',
  '소식 샘플 제목 2',
  '소식 샘플 제목 3',
  '소식 샘플 제목 4',
  '소식 샘플 제목 5',
];

const CONTENTS = [
  '소식 샘플 본문 1입니다.<br>두 번째 줄 샘플 문구입니다.',
  '소식 샘플 본문 2입니다.<br>두 번째 줄 샘플 문구입니다.',
  '소식 샘플 본문 3입니다.<br>두 번째 줄 샘플 문구입니다.',
];

export interface MockReport {
  report_idx: number;
  company: MockCompany;
  date: Date;
  title: string;
  contents: string;
  species: number[];
  files: ReturnType<typeof fileOf>[];
  toReport: () => {
    report_idx: number;
    main_file: ReturnType<typeof fileOf>;
    category_name: string[];
    report_dt: string;
  };
}

function build(): MockReport[] {
  const list: MockReport[] = [];
  let seq = 0;
  for (const c of COMPANIES) {
    const count = c.kind === 'type1' ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      seq += 1;
      const reportIdx = 5000 + c.idx * 10 + i;
      const date = addDays(-((c.idx + i * 4) % 20) - 1);
      const species = c.species.slice(0, 2);
      const files = [0, 1, 2, 3].map((n) =>
        fileOf(reportIdx * 10 + n, { kind: 'post', label: speciesName(species[n % species.length]), seed: `mf-cond-${reportIdx}-${n}`, width: 800, height: 800 }),
      );
      list.push({
        report_idx: reportIdx,
        company: c,
        date,
        title: `${speciesName(species[0])} ${TITLES[seq % TITLES.length]}`,
        contents: CONTENTS[seq % CONTENTS.length],
        species,
        files,
        toReport: () => ({
          report_idx: reportIdx,
          main_file: files[0],
          category_name: species.map(speciesName),
          report_dt: ymd(date),
        }),
      });
    }
  }
  return list.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export const CONDITIONS: MockReport[] = build();

export function reportsOf(c: MockCompany): MockReport[] {
  return CONDITIONS.filter((cond) => cond.company.idx === c.idx);
}

const typeOf = (c: MockCompany) => (c.kind === 'type1' ? ('B' as const) : ('P' as const));
const typeName = (c: MockCompany) => (c.kind === 'type1' ? '유형 1' : '유형 2');

/** 홈 게시물 모듈·장소 게시물 목록 아이템 */
export function toDisplayReport(cond: MockReport, seq: number, displayIdx = 0) {
  return {
    display_idx: displayIdx,
    report_idx: cond.report_idx,
    seq,
    title: cond.title,
    name: cond.company.name,
    type1_idx: cond.company.idx,
    report_type: typeOf(cond.company),
    report_type_name: typeName(cond.company),
    category: cond.species,
    category_name: cond.species.map(speciesName),
    main_file: cond.files[0],
    add_file: cond.files.slice(1),
    item_file: companyFile(cond.company),
    report_dt: ymd(cond.date),
    item_idx: cond.company.idx,
    item_name: cond.company.name,
  };
}
