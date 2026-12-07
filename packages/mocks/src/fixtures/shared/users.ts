import { photo } from './util';

export const DEMO_USER_ID = 1;
export const DEMO_USER_NAME = '김데모';
export const DEMO_USER_NICKNAME = '데모상품꾼';
export const DEMO_USER_TEL = '010-0000-1234';
export const DEMO_USER_EMAIL = 'demo@demo.com';
export const DEMO_USER_BIO = '데모 계정입니다.';
export const WITHDRAWN_USER_ID = 9;

export interface SharedUser {
  id: number;
  nickName: string;
  biography: string;
  isDelete: boolean;
}

export const USERS: SharedUser[] = [
  { id: DEMO_USER_ID, nickName: DEMO_USER_NICKNAME, biography: DEMO_USER_BIO },
  { id: 2, nickName: '사용자 2', biography: '샘플 소개 문구입니다.' },
  { id: 3, nickName: '사용자 3', biography: '샘플 소개 문구입니다.' },
  { id: 4, nickName: '사용자 4', biography: '샘플 소개 문구입니다.' },
  { id: 5, nickName: '사용자 5', biography: '샘플 소개 문구입니다.' },
  { id: 6, nickName: '사용자 6', biography: '샘플 소개 문구입니다.' },
  { id: 7, nickName: '사용자 7', biography: '샘플 소개 문구입니다.' },
  { id: 8, nickName: '사용자 8', biography: '샘플 소개 문구입니다.' },
  { id: WITHDRAWN_USER_ID, nickName: '탈퇴한 회원', biography: '' },
].map((user) => ({ ...user, isDelete: user.id === WITHDRAWN_USER_ID }));

export function userAvatar(id: number, size = 200, nickName?: string): string {
  const label = nickName ?? USERS.find((user) => user.id === id)?.nickName;
  return photo({ kind: 'user', label, seed: `mf-user-${id}`, width: size, height: size });
}

export function findSharedUser(id: number | null | undefined): SharedUser {
  return USERS.find((user) => user.id === id) ?? USERS[0];
}
