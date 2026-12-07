import { itemHandlers } from './item';
import { apiHandlers } from './api';
import { graphqlHandlers } from './graphql';
import { thirdPartyHandlers } from './thirdParty';

export const handlers = [
  ...itemHandlers,
  ...apiHandlers,
  ...graphqlHandlers,
  ...thirdPartyHandlers,
];
