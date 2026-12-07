import { daysAgo } from './common';
import { USERS as SHARED_USERS } from '../shared/users';
import { userAvatar } from '../shared/users';

export { DEMO_USER_ID } from '../shared/users';

export interface MockUser {
  id: number;
  nickName: string;
  profileImage: string;
  biography: string;
  createdAt: string;
  isDelete: boolean;
}

export const USERS: MockUser[] = SHARED_USERS.map((user, index) => ({
  ...user,
  profileImage: userAvatar(user.id),
  createdAt: daysAgo(400 - index * 30),
}));

export function findUser(id: number | null | undefined): MockUser {
  return USERS.find((user) => user.id === id) ?? USERS[0];
}
