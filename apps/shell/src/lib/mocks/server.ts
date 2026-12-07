import { startMockServer } from '@mf-project/mocks/node';

// SSR loader 의 fetch 를 목업으로 응답하려면 loader 보다 먼저 가로채기가 켜져 있어야 한다
startMockServer();
