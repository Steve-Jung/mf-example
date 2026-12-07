import { daysAgo } from './common';

export interface MockPolicyCategory {
  id: number;
  code: string;
  name: string;
  isEnable: boolean;
}

export const POLICY_CATEGORIES: MockPolicyCategory[] = [
  { id: 1, code: 'service', name: '서비스 이용약관', isEnable: true },
  { id: 2, code: 'privacy', name: '개인정보 처리방침', isEnable: true },
  { id: 3, code: 'location', name: '위치기반서비스 이용약관', isEnable: true },
  { id: 4, code: 'marketing', name: '마케팅 정보 수신 동의', isEnable: true },
  { id: 5, code: 'legacy', name: '구 이용약관', isEnable: false },
];

export interface MockPolicy {
  id: number;
  categoryCode: string;
  title: string;
  content: string;
  enforcementDate: string;
}

function policyHtml(name: string, version: string): string {
  return [
    `<h2>${name} (${version})</h2>`,
    '<h3>제1조 (목적)</h3>',
    '<p>이 약관은 데모 서비스(이하 "서비스")가 제공하는 기능의 이용과 관련하여 서비스와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.</p>',
    '<h3>제2조 (정의)</h3>',
    '<p>1. "이용자"란 이 약관에 따라 서비스를 이용하는 회원 및 비회원을 말합니다.<br/>2. "게시물"이란 이용자가 서비스에 게시한 글, 사진, 댓글 등을 말합니다.</p>',
    '<h3>제3조 (약관의 효력 및 변경)</h3>',
    '<p>서비스는 관련 법령을 위반하지 않는 범위에서 이 약관을 변경할 수 있으며, 변경 시 적용일자 7일 전부터 공지합니다.</p>',
    '<h3>제4조 (이용자의 의무)</h3>',
    '<p>이용자는 타인의 정보를 도용하거나 서비스 운영을 방해하는 행위를 해서는 안 됩니다.</p>',
    '<h3>부칙</h3>',
    `<p>이 약관은 ${version} 시행일부터 적용됩니다. 본 문서는 데모용 예시 문구입니다.</p>`,
  ].join('');
}

export const POLICIES: MockPolicy[] = POLICY_CATEGORIES.filter(
  (category) => category.isEnable,
).flatMap((category, index) => {
  const current = daysAgo(30 + index * 5).slice(0, 10);
  const previous = daysAgo(400 + index * 5).slice(0, 10);
  return [
    {
      id: index * 2 + 1,
      categoryCode: category.code,
      title: `${category.name} v2`,
      content: policyHtml(category.name, current),
      enforcementDate: current,
    },
    {
      id: index * 2 + 2,
      categoryCode: category.code,
      title: `${category.name} v1`,
      content: policyHtml(category.name, previous),
      enforcementDate: previous,
    },
  ];
});
